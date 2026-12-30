import { useState } from 'react'
import {
  blank,
  categories,
  statuses,
  type Item,
  dateLabel,
  today,
} from './data'
import { cover, Face, short, Timeline, Feed } from './shared'
import { money } from './studio'
import {
  Trash2,
  Undo2,
  Bookmark,
  MessageCircle,
  Pencil,
  Plus,
  LayoutGrid,
  List,
  FlaskConical,
  Send,
} from 'lucide-react'
type Props = {
  kind: string
  items: Item[]
  trash: Item[]
  open: (x: Item) => void
  pictures: Record<string, string>
  member: string
  update: (x: Item, changes: Partial<Item>) => Promise<void>
}
export function Boards({
  kind,
  trash,
  items,
  open,
  pictures,
  member,
  update,
}: Props) {
  const [pending, setPending] = useState('')
  async function moveTask(task: Item, restore = false) {
    if (pending) return
    if (
      !restore &&
      !window.confirm(
        'Delete “' +
          task.title +
          '” for everyone? You can restore it from Trash.',
      )
    )
      return
    setPending(task.id)
    try {
      await update(task, { deletedAt: restore ? '' : new Date().toISOString() })
    } finally {
      setPending('')
    }
  }
  const [id, pick] = useState(''),
    [filter, set] = useState('All'),
    [query, search] = useState(''),
    [archive, hide] = useState(false),
    [view, mode] = useState('Kanban'),
    [tab, show] = useState('Ingredients'),
    [index, slide] = useState(0),
    [month, setMonth] = useState(today().slice(0, 7)),
    [author, setAuthor] = useState('')
  const recipe = kind === 'resep',
    board = kind === 'roadmap',
    options = recipe ? statuses.resep : categories
  const all = items.filter(
    (x) =>
      x.archived === archive &&
      (!author || author === x.author) &&
      [x.title, x.note, x.tags]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  )
  const count = (k: string) =>
    all.filter((x) => k === 'All' || k === (recipe ? x.status : x.category))
  const visible = count(filter).sort(
    (a, b) => Number(!!b.pinned) - Number(!!a.pinned),
  )
  const x = visible.find((y) => y.id === id) || visible[0]
  const done = items.filter((t) => t.status === 'Complete').length
  const choose = (item: Item) => {
    if (window.innerWidth <= 1150)
      requestAnimationFrame(() =>
        document
          .querySelector('.boards .detail')
          ?.scrollIntoView({ block: 'start' }),
      )
    pick(item.id)
    slide(0)
  }
  const scores = x?.trials
    .slice()
    .reverse()
    .find((t) => t.scores && Object.keys(t.scores).length)?.scores
  const checks = x?.checks || []
  return (
    <div className={'boards ' + (recipe ? 'lab' : board ? 'kanban' : 'mood')}>
      <div>
        {board ? (
          <>
            <section className="panel progressRow">
              <b>Launch Progress</b>
              <strong>
                {items.length ? Math.round((done * 100) / items.length) : 0}%
              </strong>
              <progress value={done} max={items.length || 1} />
              {items.length} tasks　✓ {done} done　
              {items.filter((t) => t.status === 'In progress').length} in
              progress
            </section>
            <div className="subtabs">
              {['Kanban', 'Timeline', 'Calendar'].map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => mode(v)}
                >
                  {v}
                </button>
              ))}
              <button
                aria-pressed={view === 'Trash'}
                onClick={() => mode('Trash')}
              >
                <Trash2 size={16} /> Trash ({trash.length})
              </button>
            </div>
            {view === 'Trash' ? (
              <section className="panel taskTrash">
                <h2>Deleted tasks</h2>
                {!trash.length && <p>Trash is empty.</p>}
                {trash.map((task) => (
                  <div key={task.id} className="row">
                    <span>
                      <b>{task.title}</b>
                      <small>
                        {task.history?.at(-1)?.actor} ·{' '}
                        {dateLabel(task.deletedAt!)}
                      </small>
                    </span>
                    <button
                      disabled={!!pending}
                      onClick={() => moveTask(task, true)}
                    >
                      <Undo2 size={16} /> Restore
                    </button>
                  </div>
                ))}
              </section>
            ) : view === 'Kanban' ? (
              <div className="lanes">
                {statuses.roadmap.map((s, i) => {
                  const group = items.filter((t) => t.status === s)
                  return (
                    <section
                      key={s}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const t = items.find(
                          (y) => y.id === e.dataTransfer.getData('text/plain'),
                        )
                        if (t) update(t, { status: s })
                      }}
                    >
                      <b>
                        {['Backlog', 'In progress', 'Review', 'Done'][i]}　
                        {group.length}
                      </b>
                      {group.map((t) => (
                        <div className="taskEntry" key={t.id}>
                          <button
                            className="panel"
                            aria-pressed={x?.id === t.id}
                            draggable
                            onDragStart={(e) =>
                              e.dataTransfer.setData('text/plain', t.id)
                            }
                            onClick={() => choose(t)}
                          >
                            <strong>{t.title}</strong>
                            <p>{t.note}</p>
                            <span className="tag">{s}</span>
                            <small>
                              {short(t.deadline)} <Face name={t.pic} />
                            </small>
                          </button>
                          <button
                            className="removeTask"
                            title="Delete task"
                            aria-label={'Delete task ' + t.title}
                            disabled={!!pending}
                            onClick={() => moveTask(t)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => open({ ...blank(kind), status: s })}
                      >
                        ＋ Add task
                      </button>
                    </section>
                  )
                })}
              </div>
            ) : view === 'Timeline' ? (
              <Timeline tasks={items} open={open} />
            ) : (
              <section className="panel">
                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                />
                {month && (
                  <div className="calendar">
                    {Array.from(
                      {
                        length: new Date(
                          +month.slice(0, 4),
                          +month.slice(-2),
                          0,
                        ).getDate(),
                      },
                      (_, i) => {
                        const date =
                          month + '-' + String(i + 1).padStart(2, '0')
                        return (
                          <div
                            key={i}
                            style={
                              !i
                                ? {
                                    gridColumnStart:
                                      new Date(date).getUTCDay() + 1,
                                  }
                                : {}
                            }
                          >
                            <button
                              onClick={() =>
                                open({ ...blank(kind), deadline: date })
                              }
                            >
                              {i + 1} +
                            </button>
                            {items
                              .filter((t) => t.deadline === date)
                              .map((t) => (
                                <button key={t.id} onClick={() => choose(t)}>
                                  {t.title}
                                </button>
                              ))}
                          </div>
                        )
                      },
                    )}
                  </div>
                )}
              </section>
            )}
          </>
        ) : (
          <>
            <div className="subtabs">
              {['All', ...options].map((k) => (
                <button
                  key={k}
                  onClick={() => set(k)}
                  aria-pressed={filter === k}
                >
                  {k === 'All' && recipe ? 'All recipes' : k} ({count(k).length}
                  )
                </button>
              ))}
            </div>
            <div className="boardTools">
              <input
                placeholder={recipe ? 'Search recipes…' : 'Search references…'}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <select
                aria-label="Contributor"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
              >
                <option value="">All creators</option>
                {Array.from(new Set(items.map((t) => t.author))).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <label className="inline">
                <input
                  type="checkbox"
                  checked={archive}
                  onChange={(e) => hide(e.target.checked)}
                />
                Archive
              </label>
              {!recipe && (
                <button
                  aria-label="Toggle list"
                  onClick={() => mode(view === 'List' ? 'Grid' : 'List')}
                >
                  {view === 'List' ? <LayoutGrid /> : <List />}
                </button>
              )}
            </div>
            <div
              className={
                recipe || view === 'List' ? 'collection list' : 'collection'
              }
            >
              {visible.map((t) => (
                <button
                  key={t.id}
                  aria-pressed={x?.id === t.id}
                  className="card"
                  onClick={() => choose(t)}
                >
                  <div
                    className="art"
                    style={{
                      backgroundImage: 'url(' + cover(t, pictures) + ')',
                    }}
                  >
                    {!recipe && <span className="tag">{t.category}</span>}
                    {t.pinned && <Bookmark />}
                    {!pictures[t.photos[0]] && <small>Concept</small>}
                  </div>
                  <div>
                    <h2>
                      {t.title}{' '}
                      {recipe && <span className="tag">{t.status}</span>}
                    </h2>
                    <p>
                      {recipe
                        ? t.ingredients.map((a) => a.name).join(' × ')
                        : t.note}
                    </p>
                    {recipe ? (
                      <div className="duo">
                        <span>
                          Recipe cost
                          <b>
                            {t.ingredientCost != null
                              ? money(t.ingredientCost)
                              : '—'}
                          </b>
                        </span>
                        <span>
                          <FlaskConical /> Testing
                          <b>{t.trials.length} rounds</b>
                        </span>
                      </div>
                    ) : (
                      <small>
                        <Face name={t.author} /> {t.author}　<MessageCircle />{' '}
                        {t.comments?.length || 0}
                      </small>
                    )}
                  </div>
                </button>
              ))}
            </div>
            {!visible.length && (
              <section className="panel">No matching items.</section>
            )}
          </>
        )}
      </div>
      {view !== 'Trash' && x && (
        <div className="detail stack" key={x.id}>
          {!board && !recipe && (
            <div
              className="art"
              style={{
                backgroundImage: 'url(' + cover(x, pictures, index) + ')',
              }}
            >
              {x.photos.length > 1 && (
                <button onClick={() => slide((index + 1) % x.photos.length)}>
                  {index + 1} / {x.photos.length} →
                </button>
              )}
              {!pictures[x.photos[index]] && <small>Concept artwork</small>}
            </div>
          )}
          <div>
            {board && (
              <button
                className="editBtn deleteDetail"
                disabled={!!pending}
                onClick={() => moveTask(x)}
              >
                <Trash2 size={16} /> Delete task
              </button>
            )}
            <button className="editBtn" onClick={() => open(x)}>
              <Pencil /> Edit
            </button>
            <h2>
              {x.title} <span className="tag">{x.status || x.category}</span>
            </h2>
            <p>{x.note}</p>
          </div>
          {board ? (
            <>
              <div className="duo">
                <label>
                  Owner
                  <select
                    value={x.pic}
                    onChange={(e) => update(x, { pic: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    <option>Jefri</option>
                    <option>Dhika</option>
                  </select>
                </label>
                <label>
                  Deadline
                  <input
                    type="date"
                    min={x.startDate}
                    value={x.deadline}
                    onChange={(e) => {
                      if (e.target.value && e.target.validity.valid)
                        update(x, { deadline: e.target.value })
                    }}
                  />
                </label>
              </div>
              <label>
                Status
                <select
                  value={x.status}
                  onChange={(e) => update(x, { status: e.target.value })}
                >
                  {statuses.roadmap.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <div>
                <h3>
                  Checklist　{checks.filter((c) => c.done).length}/
                  {checks.length}
                </h3>
                {checks.map((c, i) => (
                  <label key={i} className="inline">
                    <input
                      type="checkbox"
                      checked={c.done}
                      onChange={() =>
                        update(x, {
                          checks: checks.map((v, j) =>
                            i === j ? { ...v, done: !v.done } : v,
                          ),
                        })
                      }
                    />
                    {c.text}
                  </label>
                ))}
                <form
                  className="boardTools"
                  onSubmit={async (e) => {
                    e.preventDefault()
                    const f = e.currentTarget,
                      text = String(new FormData(f).get('text')).trim()
                    if (text)
                      await update(x, {
                        checks: [...checks, { text, done: false }],
                      })
                    f.reset()
                  }}
                >
                  <input name="text" placeholder="Add checklist item" />
                  <button>
                    <Plus />
                  </button>
                </form>
              </div>
              <div>
                <h3>Attachments ({x.photos.length})</h3>
                <div className="boardTools">
                  {x.photos.map((p, i) => (
                    <a
                      key={p}
                      href={pictures[p]}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={'View image ' + (i + 1)}
                      style={{
                        width: 48,
                        height: 48,
                        background: 'center / cover url(' + pictures[p] + ')',
                      }}
                    />
                  ))}
                  <button onClick={() => open(x)}>＋ Add</button>
                </div>
              </div>{' '}
              <label>
                Outcome
                <textarea
                  defaultValue={x.outcome}
                  onBlur={(e) => {
                    if (e.target.value !== (x.outcome || ''))
                      update(x, { outcome: e.target.value })
                  }}
                />
              </label>
            </>
          ) : recipe ? (
            <>
              <div className="subtabs">
                {['Ingredients', 'Test log', 'Costing'].map((k) => (
                  <button
                    key={k}
                    aria-pressed={k === tab}
                    onClick={() => show(k)}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {tab === 'Ingredients' ? (
                <section className="panel">
                  <b>Output · {x.servings} serving(s)</b>
                  <table>
                    <thead>
                      <tr>
                        <th>Ingredient</th>
                        <th>Quantity</th>
                        <th>Unit</th>
                        <th>Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {x.ingredients.map((v, i) => (
                        <tr key={i}>
                          <td>{v.name}</td>
                          <td>{v.amount}</td>
                          <td>{v.unit}</td>
                          <td>{v.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p>{x.steps}</p>
                  <button onClick={() => open(x)}>＋ Add ingredient</button>
                </section>
              ) : tab === 'Costing' ? (
                <section className="panel">
                  {['Batch cost', 'Packaging / cup', 'Price / cup'].map(
                    (v, i) => (
                      <div key={i} className="row">
                        {v}　
                        {[x.ingredientCost, x.packagingCost, x.price][i] ?? '—'}
                      </div>
                    ),
                  )}
                  <button onClick={() => open(x)}>Edit costs</button>
                </section>
              ) : (
                <button onClick={() => open(x)}>＋ Record a test</button>
              )}
              <div className="sensory">
                <section className="panel">
                  <h2>Sensory score</h2>
                  {scores ? (
                    <>
                      <h1>
                        {scores.Overall ??
                          (
                            Object.values(scores).reduce((a, b) => a + b, 0) /
                            Object.keys(scores).length
                          ).toFixed(1)}{' '}
                        <small>/ 10</small>
                      </h1>
                      {Object.entries(scores).map(([k, v]) => (
                        <div className="duo" key={k}>
                          {k}
                          <progress max={10} value={v} />
                          {v}
                        </div>
                      ))}
                    </>
                  ) : (
                    <p>No sensory scores yet.</p>
                  )}
                  <button onClick={() => open(x)}>Record test</button>
                </section>
                <section className="panel">
                  <h2>Founder test notes</h2>
                  {x.trials.length === 0 && <p>No tests recorded.</p>}
                  {x.trials.map((v, i) => (
                    <div key={i}>
                      <Face name={v.author} /> {v.author} · {dateLabel(v.date)}
                      <p>
                        {v.result} {v.next}
                      </p>
                    </div>
                  ))}
                </section>
              </div>
              <Feed items={[x]} open={open} />
            </>
          ) : (
            <>
              <div>
                <Face name={x.author} /> Added by {x.author} ·{' '}
                {dateLabel(x.created)}
              </div>
              <p>{x.tags}</p>
              {/^https?:\/\//i.test(x.url) && (
                <a href={x.url} target="_blank" rel="noreferrer">
                  Open source ↗
                </a>
              )}
              <div className="duo">
                <button
                  className="primary"
                  onClick={() =>
                    open({
                      ...blank('ide'),
                      title: x.title,
                      category: x.category === 'Cart' ? 'Cart' : 'Design',
                      links: [x.id],
                    })
                  }
                >
                  Move to Decision
                </button>
                <button onClick={() => update(x, { pinned: !x.pinned })}>
                  <Bookmark /> {x.pinned ? 'Unpin' : 'Pin'}
                </button>
              </div>
            </>
          )}
          <div>
            <h3>Comments ({x.comments?.length || 0})</h3>
            {x.comments?.map((c, i) => (
              <p key={i}>
                <Face name={c.actor} /> {c.actor} · {dateLabel(c.at)}
                <br />
                {c.text}
              </p>
            ))}
            <form
              className="boardTools"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = e.currentTarget,
                  text = String(new FormData(f).get('text')).trim()
                if (text)
                  await update(x, {
                    comments: [
                      ...(x.comments || []),
                      { text, actor: member, at: new Date().toISOString() },
                    ],
                  })
                f.reset()
              }}
            >
              <input name="text" placeholder="Write a comment…" />
              <button aria-label="Send comment">
                <Send />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
