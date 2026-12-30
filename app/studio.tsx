import { compact, delta } from './shared'
import {
  ChartNoAxesColumnIncreasing,
  ChartNoAxesCombined,
  Clock,
  Gauge,
  Coins,
  Save,
  Upload,
  ChevronDown,
} from 'lucide-react'
import { useState } from 'react'
import { unzipSync, strFromU8 } from 'fflate'
import {
  forecast,
  laborChange,
  unitContribution,
  sizes,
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
  const [tab, setTab] = useState(0),
    [month, setMonth] = useState(3),
    [both, setBoth] = useState(true),
    [compare, setCompare] = useState(true)
  const a = book?.values || {},
    col = 'CDE'[scenario],
    selected = data[month],
    prev = data[month - 1]
  const units = tab === 3 && !!book
  const other = selected ? forecast(a, 1 - cart, scenario) : []
  const series = compare ? [data, other] : [data]
  const horizon = Math.max(12, month),
    flows = series.flatMap((s) => s.slice(0, horizon + 1).map((r) => r.cash))
  const min = Math.min(-1, ...flows),
    max = Math.max(1, ...flows)
  const y = (n: number) => 198 - (178 * (n - min)) / (max - min)
  function change(values: Model) {
    if (book) setDraft({ ...book, values: { ...a, ...values } })
  }
  const controls = selected
    ? [
        ...[17, 19].map((h, i) => ({
          label: i ? 'Weekend cups' : 'Weekday cups',
          value: +(a[col + h] * a[col + (h + 1)]).toFixed(2),
          min: i ? 10 : 5,
          max: i ? 80 : 50,
          step: 1,
          set: (v: number) => change({ [col + (h + 1)]: v / a[col + h] }),
          disabled: !a[col + h],
          tip: 'Daily demand before ramp and capacity limits. Adjust hours in Assumptions.',
        })),
        {
          label: 'Operating days / month',
          value: selected.daysOpen,
          min: 20,
          max: selected.weekdays + selected.weekend,
          step: 1,
          tip: 'Sets operating rates across the forecast using this month’s calendar.',
          set: (v: number) => {
            const we = Math.min(
              v,
              selected.weekend,
              Math.max(
                v - selected.weekdays,
                Math.round(
                  (v * selected.weekend) /
                    (selected.weekdays + selected.weekend),
                ),
              ),
            )
            change({
              [col + 21]: (v - we) / selected.weekdays,
              [col + 22]: we / selected.weekend,
            })
          },
          disabled: false,
        },
        {
          label: 'Labor cost / day',
          value: a['X' + 'CD'[cart] + 23],
          min: 0,
          max: 250000,
          step: 1000,
          set: (v: number) => change(laborChange(cart, v, both)),
          tip: (both ? 'Selis + Facebook' : carts[cart]) + ' · IDR',
          disabled: false,
        },
        {
          label: 'Payment fee (%)',
          value: +(a.C35 * 100).toFixed(5),
          min: 0,
          max: Math.min(10, (1 - a.C36) * 100),
          step: 0.1,
          set: (v: number) => change({ C35: v / 100 }),
          tip: 'Percent of revenue',
          disabled: false,
        },
      ]
    : []
  const pay = (s: typeof data) => {
    const n = s.findIndex((v) => v.cash >= 0)
    return n < 0 ? '>36 months' : n + ' months'
  }
  const csv =
    'data:text/csv;charset=utf-8,' +
    encodeURIComponent(
      data.length
        ? [Object.keys(data[0]), ...data.map((r) => Object.values(r))].join(
            '\n',
          )
        : '',
    )
  return (
    <div className="finance">
      <button
        hidden
        id="run"
        onClick={() => {
          if (current && !draft) setDraft(structuredClone(current))
          setTab(selected ? 0 : 1)
        }}
      >
        Run
      </button>
      <header>
        <span className="symbol">
          <ChartNoAxesColumnIncreasing />
        </span>
        <div>
          <h1>Financial Studio</h1>
          <p>Model, compare, and pressure-test Swizzle’s growth scenarios.</p>
        </div>
        <div className="header-actions">
          <button
            disabled={!book || busy || !!issue}
            onClick={async () => {
              if (book && (await save(book))) setDraft(undefined)
            }}
          >
            <Save /> Save scenario
          </button>
          {selected && (
            <a className="btn" download="forecast.csv" href={csv}>
              <Upload />
              Export <ChevronDown />
            </a>
          )}
        </div>
      </header>
      <div className="subtabs">
        {['Overview', 'Assumptions', 'Forecast', 'Unit economics'].map(
          (name, i) => (
            <button
              disabled={!selected && i !== 1 && !(units && i === 3)}
              key={name}
              aria-pressed={(selected || units ? tab : 1) === i}
              onClick={() => {
                if (i === 1 && current && !draft)
                  setDraft(structuredClone(current))
                setTab(i)
              }}
            >
              {name}
            </button>
          ),
        )}
        {draft && (
          <button onClick={() => setDraft(undefined)} disabled={busy}>
            Discard draft
          </button>
        )}
      </div>
      {selected && (
        <div className="choices">
          <b>Cart</b>
          <select
            aria-label="Primary cart"
            value={cart}
            onChange={(e) => setCart(+e.target.value)}
          >
            {carts.map((name, i) => (
              <option value={i} key={name}>
                {name}
              </option>
            ))}
          </select>
          /
          <select
            aria-label="Compare cart"
            value={Number(compare)}
            onChange={(e) => setCompare(!!+e.target.value)}
          >
            <option value={1}>{carts[1 - cart]}</option>
            <option value={0}>No comparison</option>
          </select>
          <b>Scenario</b>
          <span className="seg">
            {scenarios.map((v, i) => (
              <button
                key={v}
                aria-pressed={scenario === i}
                onClick={() => setScenario(i)}
              >
                {v.split(' ')[0]}
              </button>
            ))}
          </span>
          <b>Month</b>
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => setMonth(+e.target.value)}
          >
            {data.slice(1).map((v, i) => (
              <option key={v.month} value={i + 1}>
                M{i + 1}
              </option>
            ))}
          </select>
        </div>
      )}
      {((!selected && !units) || tab === 1) && (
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
                      setError(
                        e instanceof Error ? e.message : 'Check workbook',
                      )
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
      )}
      {selected && tab === 0 && (
        <div className="finGrid">
          <div className="stack">
            <div className="kpis">
              {(['revenue', 'profit', 'bep'] as const).map((k, i) => (
                <section className="panel" key={k}>
                  <div>
                    {
                      [
                        'Revenue (' +
                          scenarios[scenario].split(' ')[0] +
                          ', M' +
                          month +
                          ')',
                        'Operating cash profit',
                        'Operating BEP',
                      ][i]
                    }
                    {i === 0 ? (
                      <ChartNoAxesCombined />
                    ) : i === 1 ? (
                      <Coins />
                    ) : (
                      <Gauge />
                    )}
                  </div>
                  <strong title={String(selected[k])}>
                    {k === 'bep'
                      ? selected.bep === null
                        ? 'n.a.'
                        : selected.bep + ' cups'
                      : compact(selected[k])}
                  </strong>
                  {k === 'bep' ? (
                    selected.daysOpen && selected.bep ? (
                      '≈ ' +
                      (selected.bep / selected.daysOpen).toFixed(1) +
                      ' cups/day'
                    ) : (
                      '—'
                    )
                  ) : (
                    <span>
                      {delta(selected[k], prev[k])} vs M{month - 1}
                    </span>
                  )}
                </section>
              ))}
              <section className="panel">
                <div>
                  Payback period
                  <Clock />
                </div>
                {series.map((s, i) => (
                  <div key={i}>
                    <b className={'tag ' + (!i ? 'green' : '')}>
                      {carts[i ? 1 - cart : cart]}
                    </b>
                    <b>{pay(s)}</b>
                  </div>
                ))}
              </section>
            </div>
            <section className="panel plot">
              <h2>Cash-flow projection (cumulative)</h2>
              <p>Net cash since startup · {scenarios[scenario]}</p>
              <div className="legend">
                🟢 {carts[cart]}　{compare && '🟡 ' + carts[1 - cart]}　┄
                Break-even (Rp0)
              </div>
              <svg
                viewBox="0 0 800 230"
                width="100%"
                role="img"
                aria-label="Cumulative cash from startup investment"
              >
                {Array.from({ length: 7 }, (_, i) => {
                  const v = min + (i * (max - min)) / 6
                  return (
                    <g key={i}>
                      <text x="72" y={y(v) + 4} textAnchor="end">
                        {compact(v)}
                      </text>
                      <path d={'M80 ' + y(v) + 'h636'} stroke="#e4e6e2" />
                    </g>
                  )
                })}
                <path
                  d={'M80 ' + y(0) + 'h636'}
                  stroke="#111"
                  strokeDasharray="5 4"
                />
                {series.map((s, i) => {
                  const color = i ? '#abe300' : '#114822',
                    points = s.slice(0, horizon + 1),
                    end = s[horizon].cash
                  return (
                    <g key={i}>
                      <polyline
                        fill="none"
                        stroke={color}
                        strokeWidth={3}
                        points={points
                          .map((v, j) =>
                            [80 + (636 * j) / horizon, y(v.cash)].join(','),
                          )
                          .join(' ')}
                      />
                      {points.map((v, j) => (
                        <g key={j}>
                          <circle
                            onClick={() => j && setMonth(j)}
                            cx={80 + (636 * j) / horizon}
                            cy={y(v.cash)}
                            r={j === month ? 6 : 4}
                            fill="white"
                            stroke={color}
                            strokeWidth={2}
                          >
                            <title>
                              M{j} · {money(v.cash)}
                            </title>
                          </circle>
                          {!i && j % Math.ceil(horizon / 12) === 0 && (
                            <text
                              x={80 + (636 * j) / horizon}
                              textAnchor="middle"
                              y={220}
                            >
                              M{j}
                            </text>
                          )}
                        </g>
                      ))}
                      <g
                        transform={
                          'translate(720 ' +
                          Math.max(2, Math.min(176, y(end) - (i ? 31 : 0))) +
                          ')'
                        }
                      >
                        <rect width={79} height={31} rx={6} fill={color} />
                        <text x="5" y="12" fill={i ? 'black' : 'white'}>
                          {carts[i ? 1 - cart : cart]}
                          <tspan x="5" dy="14">
                            {compact(end)}
                          </tspan>
                        </text>
                      </g>
                    </g>
                  )
                })}
              </svg>
            </section>
            <section className="panel">
              <h2>Scenario summary ({scenarios[scenario]})</h2>
              <div className="compare">
                <table>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      {series.map((s, i) => (
                        <th key={i}>{carts[i ? 1 - cart : cart]}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      'Investment (initial)',
                      'Operating cash profit (M' + month + ')',
                      'Payback period',
                      'Year 1 closing cumulative cash',
                    ].map((name, j) => (
                      <tr key={j}>
                        <td>{name}</td>
                        {series.map((s, i) => (
                          <td key={i}>
                            {
                              [
                                compact(-s[0].net),
                                compact(s[month].profit),
                                pay(s),
                                compact(s[12].cash),
                              ][j]
                            }
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div>
                  <b>ⓘ　This is a model, not actual results.</b>
                  <p>
                    Figures are scenario estimates based on your assumptions.
                    Actual results may differ due to operating costs, demand,
                    and other real-world factors.
                  </p>
                </div>
              </div>
            </section>
          </div>
          <section className="panel live">
            <div>
              <h2>Live assumptions</h2>
              <p>
                Adjust key inputs and see the financial impact in real time.
              </p>
            </div>
            {controls.map((c) => (
              <label key={c.label}>
                <span>
                  {c.label} <span title={c.tip}>ⓘ</span>
                </span>
                <input
                  disabled={busy || c.disabled}
                  type="number"
                  min={Math.min(c.min, c.value)}
                  step="any"
                  max={c.max}
                  value={c.value}
                  onChange={(e) => {
                    const n = e.target.valueAsNumber
                    if (n >= 0 && n <= Math.max(c.max, c.value))
                      c.set(c.label.startsWith('Operating') ? Math.round(n) : n)
                  }}
                />
                <input
                  aria-label={c.label + ' slider'}
                  disabled={busy || c.disabled}
                  type="range"
                  style={{
                    background:
                      'linear-gradient(to right,#b8e800 ' +
                      (100 * (c.value - Math.min(c.min, c.value))) /
                        (Math.max(c.max, c.value) - Math.min(c.min, c.value) ||
                          1) +
                      '%,#dedede 0)',
                  }}
                  min={Math.min(c.min, c.value)}
                  step={c.step}
                  max={Math.max(c.max, c.value)}
                  value={c.value}
                  onChange={(e) => c.set(+e.target.value)}
                />
                <small>
                  {c.min} – {+c.max.toFixed(2)}
                </small>
              </label>
            ))}
            <div className="laborScope">
              <label>
                <input
                  type="checkbox"
                  checked={both}
                  disabled={busy}
                  onChange={(e) => setBoth(e.target.checked)}
                />{' '}
                Apply to both carts
              </label>
              <small>
                Labor edits affect{' '}
                {both ? 'Selis and Facebook' : carts[cart] + ' only'}.
              </small>
              <small>
                Selis {money(a.XC23)} · Facebook {money(a.XD23)}
              </small>
            </div>
          </section>
        </div>
      )}
      {units && (
        <div className="stack">
          <p>
            Prices and costs per cup in IDR apply to both carts and all
            scenarios. Save scenario to share changes.
          </p>
          <div className="tiles">
            {sizes.map((size, i) => {
              const col = 'CDE'[i]
              const contribution = unitContribution(a, col)
              const valid =
                a[col + 7] > 0 && [8, 9, 10].every((row) => a[col + row] >= 0)
              return (
                <section key={size} className="panel units">
                  <h2>{size}</h2>
                  {[
                    'Selling price',
                    'Ingredients',
                    'Cup',
                    'Other packaging',
                  ].map((label, j) => {
                    const key = col + (7 + j),
                      v = a[key],
                      invalid = !Number.isFinite(v) || v < 0 || (!j && !v)
                    return (
                      <label key={key}>
                        {label}
                        <span>
                          Rp
                          <input
                            type="number"
                            required
                            min={0}
                            step="any"
                            inputMode="decimal"
                            aria-label={size + ' ' + label}
                            aria-invalid={invalid}
                            disabled={busy}
                            value={Number.isFinite(v) ? v : ''}
                            onFocus={(e) => e.target.select()}
                            onChange={(e) =>
                              change({ [key]: e.target.valueAsNumber })
                            }
                          />
                        </span>
                      </label>
                    )
                  })}
                  <div className="row">
                    Contribution after fees
                    <output aria-live="polite">
                      {valid ? money(contribution) : '—'}
                    </output>
                  </div>
                  {!valid && (
                    <p role="alert">
                      Enter a positive price and costs of zero or more.
                    </p>
                  )}
                </section>
              )
            })}
          </div>
        </div>
      )}
      {selected && tab === 2 && (
        <section className="panel">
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
      )}
    </div>
  )
}
