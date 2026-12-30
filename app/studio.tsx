import { useState } from 'react'
import { unzipSync, strFromU8 } from 'fflate'
import {
  forecast,
  validate,
  groups,
  carts,
  scenarios,
  type Model,
} from './model'
import type { Item } from './data'
export const money = (n: number) => 'Rp' + Math.round(n).toLocaleString('id-ID')
export type Book = { values: Model; labels: Record<string, string> }
async function read(file: File) {
  if (file.size > 12000000) throw Error('Workbook exceeds 12 MB')
  const paths = [
    'workbook',
    'sharedStrings',
    'worksheets/sheet3',
    'worksheets/sheet4',
  ].map((name) => 'xl/' + name + '.xml')
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => paths.includes(f.name) && f.originalSize < 2000000,
  })
  const [meta, strings, ...sheets] = paths.map((p) =>
    new DOMParser().parseFromString(strFromU8(files[p]), 'application/xml'),
  )
  const names = Array.from(meta.querySelectorAll('sheet'), (el) =>
    el.getAttribute('name'),
  )
  if (
    names[2] !== 'Assumptions' ||
    names[3] !== 'Expenses' ||
    meta.querySelector('[date1904="1"]')
  )
    throw Error('Unexpected workbook layout')
  const lookup = Array.from(
    strings.querySelectorAll('si'),
    (el) => el.textContent || '',
  )
  function cell(i: number, id: string, numeric = false) {
    const el = sheets[i].querySelector('c[r="' + id + '"]')
    const raw = el?.querySelector('v')?.textContent
    const type = el?.getAttribute('t')
    if (!raw || el?.querySelector('f') || (numeric && type && type !== 'n'))
      throw Error('Check input ' + names[i + 2] + ' ' + id)
    return type === 's' ? lookup[Number(raw)] : raw
  }
  const values: Model = {},
    labels: Book['labels'] = {}
  for (const { name, col, rows } of groups) {
    const i = Number(col.startsWith('X')),
      letter = col.slice(-1)
    if (
      name !== 'Shared' &&
      cell(i, letter + (rows[0] === 17 ? 16 : 6)) !== name
    )
      throw Error('Expected ' + name)
    for (const r of rows) {
      values[col + r] = Number(cell(i, letter + r, true))
      labels[col + r] = cell(i, 'B' + r)
    }
  }
  return { values, labels }
}
export function Studio({
  versions,
  save,
  busy,
}: {
  versions: Item[]
  save: (b: Book) => Promise<boolean>
  busy: boolean
}) {
  const [cart, setCart] = useState(0),
    [scenario, setScenario] = useState(1),
    [draft, setDraft] = useState<Book>(),
    [error, setError] = useState('')
  const current = versions.at(-1)?.book,
    book = draft || current
  const issue = book ? validate(book.values) : ''
  const data = book && !issue ? forecast(book.values, cart, scenario) : []
  const max = Math.max(1, ...data.map((r) => r.cash)),
    min = Math.min(0, ...data.map((r) => r.cash))
  const y = (n: number) => 170 - (150 * (n - min)) / (max - min)
  const pay = data.findIndex((r) => r.cash >= 0)
  return (
    <div className="stack">
      <section className="panel">
        <div className="tools">
          <label>
            Import Swizzle model · XLSX
            <input
              disabled={busy}
              type="file"
              accept=".xlsx"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file)
                  try {
                    setDraft(await read(file))
                    setError('')
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Check workbook')
                  }
              }}
            />
          </label>
          {versions.length > 0 && (
            <label>
              Saved versions
              <select
                value={draft ? 'draft' : versions.at(-1)?.id}
                onChange={(e) =>
                  setDraft(
                    structuredClone(
                      versions.find((v) => v.id === e.target.value)?.book,
                    ),
                  )
                }
              >
                {draft && <option value="draft">Unsaved preview</option>}
                {versions.map((v, i) => (
                  <option key={v.id} value={v.id}>
                    v{i + 1} · {v.author} · {v.created.slice(0, 10)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {draft ? (
            <>
              <button
                disabled={busy || !!issue}
                className="primary"
                onClick={async () => {
                  if (await save(draft)) setDraft(undefined)
                }}
              >
                Save shared version
              </button>
              <button disabled={busy} onClick={() => setDraft(undefined)}>
                Discard
              </button>
            </>
          ) : (
            current && (
              <button onClick={() => setDraft(structuredClone(current))}>
                Edit assumptions
              </button>
            )
          )}
        </div>
        <p>
          {error ||
            issue ||
            (draft
              ? 'Preview only · rates use decimals (0.5 = 50%). Review changes before saving.'
              : current
                ? 'Shared forecast · IDR · excluding actual transactions'
                : 'Select the original financial workbook. Only approved inputs are shared.')}
        </p>
        {draft &&
          groups.map((g) => (
            <details key={g.name}>
              <summary>
                {g.name} ·{' '}
                {
                  g.rows.filter(
                    (r) =>
                      draft.values[g.col + r] !== current?.values[g.col + r],
                  ).length
                }{' '}
                changes
              </summary>
              <div className="tiles">
                {g.rows.map((r) => {
                  const key = g.col + r,
                    v = draft.values[key],
                    old = current?.values[key]
                  return (
                    <label key={key}>
                      {draft.labels[key]}{' '}
                      {key === 'C34' ? '(Excel date serial)' : ''}
                      <input
                        type="number"
                        step="any"
                        disabled={busy}
                        value={Number.isFinite(v) ? v : ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            values: {
                              ...draft.values,
                              [key]: e.target.valueAsNumber,
                            },
                          })
                        }
                      />
                      {old !== undefined && v !== old && (
                        <button
                          onClick={() =>
                            setDraft({
                              ...draft,
                              values: { ...draft.values, [key]: old },
                            })
                          }
                        >
                          Reset to {old}
                        </button>
                      )}
                    </label>
                  )
                })}
              </div>
            </details>
          ))}
      </section>
      {!!data.length && (
        <>
          <div className="tools">
            {[carts, scenarios].map((list, i) => (
              <div key={i}>
                {list.map((name, j) => (
                  <button
                    key={name}
                    aria-pressed={(i ? scenario : cart) === j}
                    className={(i ? scenario : cart) === j ? 'selected' : ''}
                    onClick={() => (i ? setScenario : setCart)(j)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="tiles">
            {Object.entries({
              'Startup investment': money(-data[0].net),
              'M3 revenue': money(data[3].revenue),
              'M3 operating profit': money(data[3].profit),
              Payback: pay < 0 ? '>36 months' : 'M' + pay,
              'Additional buffer': money(-min + data[0].net),
              'M36 net cash': money(data[36].cash),
            }).map(([k, v]) => (
              <section key={k} className="panel">
                {k}
                <h2>{v}</h2>
              </section>
            ))}
          </div>
          <section className="panel">
            <h2>Cumulative cash flow · M0 – M36</h2>
            <svg viewBox="0 0 740 190" width="100%">
              <path
                d={'M10 ' + y(0) + 'h720'}
                stroke="#999"
                strokeDasharray="4 5"
              />
              <polyline
                fill="none"
                stroke="#165438"
                strokeWidth="3"
                points={data
                  .map((r, i) => [10 + i * 20, y(r.cash)].join(','))
                  .join(' ')}
              />
              {data.map((r, i) => (
                <circle
                  key={i}
                  cx={10 + i * 20}
                  cy={y(r.cash)}
                  r="4"
                  stroke="#165438"
                  fill="#daff56"
                >
                  <title>
                    {r.month} · {money(r.cash)}
                  </title>
                </circle>
              ))}
            </svg>
            <a
              download="forecast.csv"
              href={
                'data:text/csv;charset=utf-8,' +
                encodeURIComponent(
                  [
                    Object.keys(data[0]),
                    ...data.map((r) => Object.values(r)),
                  ].join('\n'),
                )
              }
            >
              Download forecast ↓
            </a>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {Object.keys(data[0]).map((k) => (
                      <th key={k}>{k}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.map((r) => (
                    <tr key={r.month}>
                      {Object.values(r).map((v, i) => (
                        <td key={i}>{v?.toLocaleString('id-ID') ?? 'n.a.'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
