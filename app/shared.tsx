import { useState } from 'react'
import { type Item, dateLabel, late } from './data'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Rocket,
  FlaskConical,
  Package,
  Store,
  Megaphone,
  ChevronRight,
  TriangleAlert,
  Square,
} from 'lucide-react'
export const compact = (n: number) =>
  (n < 0 ? '−' : '') +
  'Rp' +
  (Math.abs(n) >= 1e6
    ? (Math.abs(n) / 1e6).toFixed(2) + 'M'
    : Math.round(Math.abs(n)).toLocaleString('en-US'))
export const short = (s: string) =>
  s
    ? new Date(s).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'Asia/Jakarta',
      })
    : '—'
export function Face({ name }: { name: string }) {
  return (
    <i
      className={
        'face ' +
        (name === 'Dhika' ? 'purple' : name === 'Jefri' ? '' : 'neutral')
      }
      title={name || 'Unassigned'}
    >
      {name?.[0] || '–'}
    </i>
  )
}
export function cover(x: Item, pictures: Record<string, string>, index = 0) {
  const name = /mango/i.test(x.title)
    ? 'mango-banana'
    : /choco|coffee/i.test(x.title)
      ? 'choco-banana'
      : /matcha|green/i.test(x.title)
        ? 'matcha'
        : /cart/i.test(x.category)
          ? 'mobile-cart'
          : /packag/i.test(x.category)
            ? 'takeaway-cups'
            : 'strawban'
  return pictures[x.photos[index]] || '/concepts/' + name + '.png'
}
export function record(x: Item, actor: string, action: string) {
  const at = new Date().toISOString()
  return {
    ...x,
    updated: at,
    history: [...(x.history || []), { actor, action, at }],
  }
}
export function Feed({
  items,
  open,
  all = false,
}: {
  items: Item[]
  open: (x: Item) => void
  all?: boolean
}) {
  const [more, set] = useState(all)
  const [now] = useState(() => Date.now())
  const entries = items
    .flatMap((x) =>
      (x.history?.length
        ? x.history
        : [
            {
              actor: x.updated ? '' : x.author,
              action: x.updated ? 'Updated' : 'Added',
              at: x.updated || x.created,
            },
          ]
      ).map((e) => ({ ...e, x })),
    )
    .sort((a, b) => b.at.localeCompare(a.at))
  return (
    <section className="panel feed">
      <h2>
        <Activity /> Collaborative Activity{' '}
        {!all && (
          <button onClick={() => set(!more)}>
            {more ? 'Show less' : 'View all'} <ArrowRight />
          </button>
        )}
      </h2>
      {entries
        .slice(0, more ? undefined : 4)
        .map(({ actor, action, at, x }, i) => {
          const minutes = Math.max(
            0,
            Math.floor((now - Date.parse(at)) / 60000),
          )
          return (
            <button key={i} className="event" onClick={() => open(x)}>
              <Face name={actor} />
              <span>
                <b>{actor}</b> {action} {x.title}
                <small>
                  {x.book ? 'Financial Studio' : x.status || x.category} ·{' '}
                  {dateLabel(at)}
                </small>
              </span>
              <small>
                {minutes < 1
                  ? 'Just now'
                  : minutes < 60
                    ? minutes + ' min ago'
                    : minutes < 1440
                      ? Math.floor(minutes / 60) + ' hr ago'
                      : short(at)}
              </small>
            </button>
          )
        })}
    </section>
  )
}
export function Timeline({
  tasks,
  open,
}: {
  tasks: Item[]
  open: (x: Item) => void
}) {
  const [list, set] = useState(false)
  const first = Math.min(
      ...tasks.map((x) => Date.parse(x.startDate || x.deadline)),
    ),
    last = tasks.at(-1)?.deadline || '',
    span = Date.parse(last) - first + 86400000
  return (
    <section className="panel plan">
      <h2>
        <Rocket />{' '}
        <span>
          Launch Timeline<small>From prep to grand opening.</small>
        </span>
        <span className="seg">
          <button aria-pressed={!list} onClick={() => set(false)}>
            Timeline
          </button>
          <button aria-pressed={list} onClick={() => set(true)}>
            List
          </button>
        </span>
        <small>
          <CalendarDays /> Target launch · {dateLabel(last)}
        </small>
      </h2>
      {!list && tasks.length > 0 && (
        <div className="axis">
          {[0, 0.25, 0.5, 0.75, 1].map((v) => (
            <span key={v}>
              {short(new Date(first + (span - 86400000) * v).toISOString())}
            </span>
          ))}
        </div>
      )}
      {tasks.map((x, i) => {
        const Icon = [FlaskConical, Package, Megaphone, Store, Rocket][i % 5],
          start = Date.parse(x.startDate || x.deadline),
          pct = (100 * (start - first)) / span
        return (
          <button key={x.id} className="trackline" onClick={() => open(x)}>
            <Icon />
            <b>{x.title}</b>
            <Face name={x.pic} />
            {list ? (
              <span>
                {x.status} · {short(x.deadline)}
              </span>
            ) : (
              <span className="lane">
                <i
                  style={{
                    left: Math.min(74, pct) + '%',
                    width:
                      Math.min(
                        100 - Math.min(74, pct),
                        Math.max(
                          26,
                          (100 * (Date.parse(x.deadline) - start + 86400000)) /
                            span,
                        ),
                      ) + '%',
                  }}
                >
                  {x.startDate ? short(x.startDate) + ' – ' : ''}
                  {short(x.deadline)}
                </i>
              </span>
            )}
          </button>
        )
      })}
    </section>
  )
}
type Props = {
  items: Item[]
  tasks: Item[]
  pictures: Record<string, string>
  open: (x: Item) => void
  go: (p: 'financial' | 'roadmap' | 'resep') => void
  toggle: (x: Item) => void
  projection: { revenue: number; gross: number }[]
}
export function Overview({
  items,
  tasks,
  pictures,
  open,
  go,
  toggle,
  projection,
}: Props) {
  const pending = tasks.filter((x) => x.status !== 'Complete'),
    next = pending.find((x) => !late(x)) || pending[0],
    testing = items.filter(
      (x) => x.kind === 'resep' && !x.archived && x.status === 'Testing',
    )
  const r = projection[3],
    bars = projection.slice(1, 9),
    prev = projection[2]
  return (
    <div className="stack overview">
      <section className="banner">
        <div>
          <b>LAUNCH PREP</b>
          <h2>
            Let’s get Swizzle
            <br />
            ready for <u>launch.</u>
          </h2>
        </div>
        <div>
          Launch readiness
          <h2>
            {tasks.length - pending.length} <span>/ {tasks.length}</span>
          </h2>
          <progress
            value={tasks.length - pending.length}
            max={tasks.length || 1}
          />
        </div>
        <div>
          Next task
          {next ? (
            <>
              <button onClick={() => open(next)}>
                <Square />
                {next.title}
                <ArrowRight />
              </button>
              <small>
                {next.pic}　·　Due {short(next.deadline)}
              </small>
            </>
          ) : (
            <p>All clear</p>
          )}
        </div>
        <i className="drink" />
      </section>
      <div className="summary">
        <section className="panel">
          <h2>
            Active Tasks
            <button onClick={() => go('roadmap')}>
              View all <ArrowRight />
            </button>
          </h2>
          <div className="count">
            <strong>
              {pending.filter((x) => x.status === 'In progress').length}
            </strong>
            in progress{' '}
            <b>
              <TriangleAlert />
              {pending.filter(late).length} overdue
            </b>
          </div>
          {pending.slice(0, 4).map((x) => (
            <div className={'todo ' + (late(x) ? 'due' : '')} key={x.id}>
              <button
                aria-label={'Complete ' + x.title}
                onClick={() => toggle(x)}
              >
                <Square />
              </button>
              <button onClick={() => open(x)}>{x.title}</button>
              <small>{short(x.deadline)}</small>
            </div>
          ))}
        </section>
        <section className="panel">
          <h2>
            Testing Recipes
            <button onClick={() => go('resep')}>
              View lab <ArrowRight />
            </button>
          </h2>
          <div className="count">
            <strong>{testing.length}</strong>in testing
          </div>
          {testing.slice(0, 2).map((x) => (
            <button key={x.id} className="recipeLine" onClick={() => open(x)}>
              <i
                style={{ backgroundImage: 'url(' + cover(x, pictures) + ')' }}
              />
              <span>
                {x.title}
                <small>{x.ingredients.map((y) => y.name).join(' · ')}</small>
              </span>
              <b className="tag">Testing</b>
              <ChevronRight />
            </button>
          ))}
          {!testing.length && <p>No recipes in testing.</p>}
        </section>
        <section className="panel outlook">
          <h2>
            Cash Outlook
            <button onClick={() => go('financial')}>
              View details <ArrowRight />
            </button>
          </h2>
          {r ? (
            <>
              <div className="count">
                <strong>
                  {compact(r.revenue)}
                  <small>Monthly base revenue · M3</small>
                </strong>
                {prev.revenue > 0 && (
                  <em>
                    {delta(r.revenue, prev.revenue)}
                    <small>vs. M2</small>
                  </em>
                )}
              </div>
              <div className="split">
                <div className="bars">
                  {bars.map((v, i) => (
                    <i
                      key={i}
                      title={'M' + (i + 1) + ' ' + compact(v.revenue)}
                      style={{
                        height:
                          (100 * v.revenue) /
                            Math.max(1, ...bars.map((b) => b.revenue)) +
                          '%',
                      }}
                    />
                  ))}
                </div>
                <div>
                  {['Projected revenue', 'COGS', 'Gross profit'].map((k, i) => (
                    <div key={k}>
                      {k}
                      <b>
                        {compact([r.revenue, r.gross - r.revenue, r.gross][i])}
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <button onClick={() => go('financial')}>Import workbook</button>
          )}
        </section>
      </div>
      <div className="lower">
        <Timeline tasks={tasks} open={open} />
        <Feed items={items} open={open} />
      </div>
    </div>
  )
}
export const delta = (n: number, prev: number) =>
  prev
    ? (n - prev >= 0 ? '▲ +' : '▼ ') +
      (((n - prev) / Math.abs(prev)) * 100).toFixed(1) +
      '%'
    : '—'
