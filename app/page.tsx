'use client'
import Image from 'next/image'
import { Face, Feed, Overview, record } from './shared'
import { Boards } from './boards'
import {
  House,
  Rocket,
  Layers,
  SquareCheck,
  ChartNoAxesColumnIncreasing,
  Bell,
  Search,
  ChevronDown,
  ChartNoAxesColumn,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  Images,
  FlaskConical,
  ArrowUpRight,
  Plus,
  ShoppingCart,
  Palette,
  NotebookPen,
  Utensils,
  LogOut,
} from 'lucide-react'
import { launchPlan } from './launch-plan'

import { Studio, money } from './studio'
import { forecast } from './model'
import { createClient } from '@supabase/supabase-js'
import {
  blank,
  categories,
  dateLabel,
  late,
  normalize,
  statuses,
  today,
  type Item,
} from './data'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const db = url && key ? createClient(url, key) : null
const pages = {
  dashboard: 'Overview',
  referensi: 'Moodboard',
  resep: 'Recipe Lab',
  roadmap: 'Launch Board',
  ide: 'Decisions',
  financial: 'Financial Studio',
  operations: 'Operations',
  brand: 'Brand Kit',
  notes: 'Notes',
}
type Page = keyof typeof pages
const icons = [
  House,
  Images,
  FlaskConical,
  Rocket,
  SquareCheck,
  ChartNoAxesColumnIncreasing,
  Layers,
  Palette,
  NotebookPen,
]
const decisionIcons = [Utensils, FlaskConical, ShoppingCart, Palette]
const decisionCategories = ['Menu', 'Recipe', 'Cart', 'Design']
const people = ['Jefri', 'Dhika']
const bytes = 5 * 1024 * 1024
const imageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]
const safeUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function socialPlatform(value: string) {
  if (!safeUrl(value)) return null
  const host = new URL(value).hostname.replace(/\.$/, '')
  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) return 'TikTok'
  if (host === 'instagram.com' || host.endsWith('.instagram.com'))
    return 'Instagram'
  return null
}

export default function Home() {
  const [member, setMember] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [items, setItems] = useState<Item[]>([])
  const [page, setPage] = useState<Page>('dashboard')
  const [edit, setEdit] = useState<Item | null>(null)
  const [bubble, setBubble] = useState('')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')

  const [account, setAccount] = useState('')
  const [profile, setProfile] = useState('')
  const [entered, setEntered] = useState(false)
  const [menu, setMenu] = useState('')
  const [identity, setIdentity] = useState('')
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        document.getElementById('find')?.focus()
      }
      if (e.key === 'Escape') {
        setSearch('')
        setMenu('')
      }
    }
    window.addEventListener('keydown', keys)
    return () => window.removeEventListener('keydown', keys)
  }, [])
  const [archive, setArchive] = useState(false)
  const [photo, setPhoto] = useState('')
  const [pictures, setPictures] = useState<Record<string, string>>({})
  const [files, setFiles] = useState<File[]>([])
  const [duplicate, setDuplicate] = useState(false)
  const [scores, setScores] = useState<Record<string, number>>({})
  const [trial, setTrial] = useState(false)
  const [result, setResult] = useState('')
  const [next, setNext] = useState('')
  const [testDate, setTestDate] = useState('')
  useEffect(() => {
    let active = true
    let loadedId = ''
    async function load() {
      try {
        if (!db) return
        const {
          data: { session },
        } = await db.auth.getSession()
        if (!session) return
        loadedId = session.user.id
        const { data: membership, error: membershipError } = await db
          .from('members')
          .select('display_name')
          .eq('user_id', session.user.id)
          .maybeSingle()
        if (membershipError) throw membershipError
        if (!membership)
          throw new Error('This account has no workspace access.')
        const readItems = () =>
          db!.from('items').select('id, data, updated_at').order('created_at')
        const { data, error } = await readItems()
        if (error) throw error
        const records: Item[] = data.map((row) => normalize(row.data))
        const existing = new Set(records.map((item) => item.id))
        const missing = launchPlan(membership.display_name).filter(
          (item) => !existing.has(item.id),
        )
        if (missing.length) {
          const saved = await db.from('items').upsert(
            missing.map((item) => ({ id: item.id, data: item })),
            { onConflict: 'id', ignoreDuplicates: true },
          )
          if (saved.error) {
            if (active) {
              setItems(records)
              setError('Could not add the launch plan. Reload to try again.')
            }
          } else {
            const refreshed = await db
              .from('items')
              .select('data')
              .order('created_at')
            if (refreshed.error) throw refreshed.error
            if (active)
              setItems(refreshed.data.map((row) => normalize(row.data)))
          }
        }
        if (active) {
          const name =
            people.find(
              (p) =>
                p.toLowerCase() ===
                membership.display_name.trim().toLowerCase(),
            ) ||
            people.find((p) => p === session.user.user_metadata?.swizzleFounder)
          setAccount(session.user.email || 'Authenticated member')
          setProfile(name || '')
          if (name) setMember(name)
          if (!missing.length) setItems(records)
        }
      } catch (e) {
        if (active)
          setError(
            e instanceof Error
              ? e.message
              : 'Could not load the workspace. Reload and try again.',
          )
      } finally {
        if (active) setReady(true)
      }
    }
    const listener = db?.auth.onAuthStateChange((event, session) => {
      if (
        event === 'SIGNED_OUT' ||
        (event === 'SIGNED_IN' &&
          session &&
          loadedId &&
          loadedId !== session.user.id)
      )
        window.location.reload()
    })
    void load()
    return () => {
      listener?.data.subscription.unsubscribe()
      active = false
    }
  }, [])
  useEffect(() => {
    if (!entered || !member || !db || busy || edit) return
    let active = true
    async function sync() {
      if (document.hidden) return
      const { data, error } = await db!
        .from('items')
        .select('data')
        .order('created_at')
      if (!active) return
      if (error) {
        setError('Sync failed. Reload to reconnect.')
        return
      }
      setItems((old) =>
        JSON.stringify(old) ===
        JSON.stringify(data.map((row) => normalize(row.data)))
          ? old
          : data.map((row) => normalize(row.data)),
      )
    }
    const timer = setInterval(sync, 30000)
    window.addEventListener('focus', sync)
    return () => {
      active = false
      clearInterval(timer)
      window.removeEventListener('focus', sync)
    }
  }, [entered, member, busy, edit])
  useEffect(() => {
    if (!db) return
    const storage = db.storage.from('swizzle')
    const paths = [...new Set(items.flatMap((item) => item.photos))]
    let active = true
    async function refresh() {
      if (!paths.length) return
      const { data } = await storage.createSignedUrls(paths, 3600)
      if (active && data)
        setPictures(
          Object.fromEntries(
            data.filter((p) => p.signedUrl).map((p) => [p.path, p.signedUrl]),
          ),
        )
    }
    void refresh()
    const timer = setInterval(refresh, 3000000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [items])
  function open(item: Item) {
    setEdit(structuredClone(item))
    setFiles([])
    setError('')
    setDuplicate(false)
    setTrial(false)
    setScores({})
    setResult('')
    setNext('')
    setTestDate(today())
  }
  async function updateMilestone(item: Item, changes: Partial<Item>) {
    if (!db || !member) throw new Error('Sign in to update milestones.')
    const updated = record(
      { ...item, ...changes },
      member,
      changes.deletedAt !== undefined
        ? changes.deletedAt
          ? 'deleted'
          : 'restored'
        : changes.comments
          ? 'commented on'
          : changes.status === 'Complete'
            ? 'completed'
            : 'updated',
    )
    let update = db.from('items').update({ data: updated }).eq('id', item.id)
    update =
      item.updated === undefined
        ? update.is('data->>updated', null)
        : update.eq('data->>updated', item.updated)
    const { data, error } = await update.select('id').maybeSingle()
    if (error) throw new Error('Could not save. Try again.')
    if (!data) throw new Error('This milestone changed. Reload and try again.')
    setItems((items) =>
      items.map((entry) => (entry.id === item.id ? updated : entry)),
    )
  }
  function patch(changes: Partial<Item>) {
    setEdit((previous) => (previous ? { ...previous, ...changes } : null))
  }
  async function persist(event: FormEvent) {
    event.preventDefault()
    if (!edit || busy) return
    setError('')
    const photoOnly = edit.kind === 'referensi' && edit.category === 'Design'
    const address = photoOnly ? '' : edit.url.trim()
    const platform = edit.kind === 'referensi' ? socialPlatform(address) : null
    const title =
      edit.kind === 'notes'
        ? edit.note.trim().split(/\r?\n/)[0].slice(0, 80)
        : edit.title.trim() || (platform ? platform + ' reference' : '')
    if (photoOnly && !edit.photos.length && !files.length) {
      setError('Add at least one design photo.')
      return
    }
    if (
      edit.kind === 'roadmap' &&
      edit.startDate &&
      edit.startDate > edit.deadline
    ) {
      setError('The start date must be on or before the deadline.')
      return
    }
    if (!title) {
      setError(
        edit.kind === 'notes'
          ? 'Write something before saving.'
          : 'Enter a title.',
      )
      return
    }
    if (
      edit.kind === 'ide' &&
      edit.status === 'Final' &&
      !edit.decision.trim()
    ) {
      setError('Enter the final choice.')
      return
    }
    if (address && !safeUrl(address)) {
      setError('Enter a valid HTTP or HTTPS URL.')
      return
    }
    if (
      address &&
      !duplicate &&
      items.some(
        (item) =>
          item.id !== edit.id &&
          item.category !== 'Design' &&
          item.url === address,
      )
    ) {
      setDuplicate(true)
      setError(
        'This URL already exists. Select Save again to keep a separate entry.',
      )
      return
    }
    if (trial && (!result.trim() || !testDate)) {
      setError('Enter the test date and results.')
      return
    }
    setBusy(true)
    try {
      const actor = member
      const uploads = await Promise.all(
        files.map(async (file) => {
          if (!db || !member)
            throw new Error('Sign in before uploading photos.')
          const path = crypto.randomUUID()
          const { error } = await db.storage
            .from('swizzle')
            .upload(path, file, { contentType: file.type })
          if (error) throw new Error(error.message)
          return path
        }),
      )
      const item = {
        ...record(edit, member, edit.author ? 'updated' : 'added'),
        title,
        url: address,
        photos: [...edit.photos, ...uploads],
        author: edit.author || actor,
        updated: new Date().toISOString(),
        trials: trial
          ? [
              ...edit.trials,
              {
                date: testDate,
                scores,
                author: actor,
                ingredients: structuredClone(edit.ingredients),
                result,
                next,
              },
            ]
          : edit.trials,
      }
      const all = items.some((x) => x.id === item.id)
        ? items.map((x) => (x.id === item.id ? item : x))
        : [...items, item]
      if (db && member) {
        const update = db.from('items').update({ data: item }).eq('id', item.id)
        const guarded =
          edit.updated == null
            ? update.is('data->>updated', null)
            : update.eq('data->>updated', edit.updated)
        const response = items.some((x) => x.id === item.id)
          ? await guarded.select('id').single()
          : await db.from('items').insert({ id: item.id, data: item })
        if (response.error?.code === 'PGRST116')
          throw Error(
            'This entry changed. Copy your edits and reload before saving.',
          )
        if (response.error) throw new Error(response.error.message)
      } else throw new Error('Sign in to save changes.')
      if (item.kind === 'notes') {
        setNoteSearch('')
        setArchive(item.archived)
      }
      setItems(all)
      setEdit(null)
      setBubble('Saved.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Try again.')
    } finally {
      setBusy(false)
    }
  }
  async function login(event: FormEvent) {
    event.preventDefault()
    if (!db) return
    setBusy(true)
    setError('')
    const { error } = await db.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setError('Check your email and password.')
    else window.location.reload()
  }
  async function moveBrandAsset(asset: Item, restore = false) {
    if (!db || !member || busy) return
    if (
      !restore &&
      !window.confirm(
        'Move “' + asset.title + '” to Brand Kit Trash for everyone?',
      )
    )
      return
    setBusy(true)
    setError('')
    try {
      const deletedAt = restore ? '' : new Date().toISOString()
      if (items.some((item) => item.id === asset.id)) {
        await updateMilestone(asset, { deletedAt })
      } else {
        const entry = record(
          { ...asset, deletedAt, author: member },
          member,
          'deleted',
        )
        const { error } = await db
          .from('items')
          .insert({ id: entry.id, data: entry })
        if (error) throw error
        setItems((previous) => [...previous, entry])
      }
      setBubble(restore ? 'Asset restored.' : 'Asset moved to Trash.')
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Could not update the asset. Refresh and try again.',
      )
    } finally {
      setBusy(false)
    }
  }
  const [showBrandTrash, setShowBrandTrash] = useState(false)
  const [downloadingPhoto, setDownloadingPhoto] = useState('')
  async function downloadBrandPhoto(asset: Item, path: string, index: number) {
    if (!db || downloadingPhoto) return
    setDownloadingPhoto(path)
    setError('')
    try {
      const { data, error } = await db.storage.from('swizzle').download(path)
      if (error) throw error
      const extension = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' } as Record<string, string>)[data.type] || 'bin'
      const filename = (asset.title.replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').trim() || 'swizzle-asset') + (asset.photos.length > 1 ? '-' + (index + 1) : '') + '.' + extension
      const url = URL.createObjectURL(data)
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError('Download failed. Please try again.')
    } finally {
      setDownloadingPhoto('')
    }
  }
  const brandTrash = items.filter(
    (asset) => asset.kind === 'brand' && asset.deletedAt,
  )
  const activeItems = items.filter((x) => !x.deletedAt)
  const milestones = activeItems
    .filter((x) => x.kind === 'roadmap')
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
  const src = (value: string) => pictures[value]
  const tag = (x: Item) => (
    <span
      className={
        'tag ' +
        (late(x)
          ? 'red'
          : x.status === 'Complete' || x.status === 'Ready to sell'
            ? 'green'
            : x.status === 'In progress' || x.status === 'Testing'
              ? 'amber'
              : '')
      }
    >
      {late(x)
        ? '! Overdue'
        : x.status === 'Complete'
          ? '✓ Complete'
          : x.status || x.category}
    </span>
  )
  const rows = (list: Item[], fallback: string) => (
    <>
      {list.length ? (
        list.map((x) => (
          <button className="row" key={x.id} onClick={() => open(x)}>
            <span>
              <strong>{x.title}</strong>
              <small>
                {x.deadline
                  ? [dateLabel(x.deadline), x.pic].filter(Boolean).join(' · ')
                  : x.kind === 'referensi'
                    ? dateLabel(x.created) + ' · ' + x.author
                    : x.kind === 'resep'
                      ? x.ingredients.length + ' ingredients'
                      : x.author}
              </small>
            </span>
            {tag(x)}
          </button>
        ))
      ) : (
        <p className="muted">{fallback}</p>
      )}
    </>
  )
  const versions = items.filter((x) => x.book)
  const model = versions.at(-1)?.book
  const projection = model ? forecast(model.values) : []
  const [noteSearch, setNoteSearch] = useState('')
  const notes = items
    .filter(
      (x) =>
        x.kind === 'notes' &&
        x.archived === archive &&
        x.note.toLowerCase().includes(noteSearch.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        b.updated.localeCompare(a.updated),
    )
  const logs = items.filter((x) => x.kind === 'operations')
  const total = (category: string) =>
    logs
      .filter((x) => !x.archived && x.category === category)
      .reduce(
        (a, x) =>
          a +
          (x.quantity || 0) * (x.amount || 0) +
          (category === 'Sale' ? -1 : 1) * (x.fee || 0),
        0,
      )
  const add = (kind: string) =>
    open(
      kind === 'operations'
        ? {
            ...blank(kind),
            category: 'Sale',
            deadline: today(),
            quantity: 1,
            fee: 0,
          }
        : kind === 'brand'
          ? { ...blank(kind), category: 'Packaging' }
          : blank(kind),
    )
  async function logout() {
    await db?.auth.signOut()
    window.location.reload()
  }
  async function enter() {
    if (!db) return
    if (!profile) {
      if (!identity) return
      setBusy(true)
      const { error } = await db.auth.updateUser({
        data: { swizzleFounder: identity },
      })
      setBusy(false)
      if (error) {
        setError(error.message)
        return
      }
      setMember(identity)
      setProfile(identity)
    }
    setEntered(true)
  }
  const go = (p: Page) => {
    setPage(p)
    setMenu('')
    setSearch('')
    setError('')
    setBubble('')
  }
  const inspect = (x: Item) => {
    setMenu('')
    setSearch('')
    if (x.book) go('financial')
    else open(x)
  }
  const saveChange = async (x: Item, changes: Partial<Item>) => {
    try {
      await updateMilestone(x, changes)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    }
  }
  const logo = (
    <div className="brand">
      <span className="brand-name">
        swizzle.<i>✳</i>
      </span>
      <span className="brand-hq">HQ</span>
    </div>
  )
  if (!entered || !member)
    return (
      <main className="gate">
        <div className="panel">
          {logo}
          <h1>Founder Workspace</h1>
          {error && <p role="alert">{error}</p>}
          {!ready ? (
            <p>Loading…</p>
          ) : !db ? (
            <p>Connect Supabase to sign in.</p>
          ) : account ? (
            <div className="stack">
              <p>Signed in as {account}</p>
              {profile ? (
                <h2>
                  <Face name={profile} /> {profile}
                </h2>
              ) : (
                <label>
                  Confirm your name for this account
                  <select
                    value={identity}
                    onChange={(e) => setIdentity(e.target.value)}
                  >
                    <option value="">Choose your name</option>
                    {people.map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
              )}
              <button
                className="primary"
                disabled={busy || (!identity && !profile)}
                onClick={enter}
              >
                {profile || identity
                  ? 'Continue as ' + (profile || identity)
                  : 'Select your profile'}
              </button>
              <button onClick={logout}>Switch account</button>
            </div>
          ) : (
            <form onSubmit={login}>
              <label>
                Email
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button disabled={busy} className="primary">
                Sign in
              </button>
            </form>
          )}
        </div>
      </main>
    )
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(new Date()),
  )
  const home = page === 'dashboard',
    finance = page === 'financial'
  return (
    <div className={'shell ' + (page === 'brand' ? 'brand-kit' : page)}>
      <aside>
        {logo}{' '}
        <nav aria-label="Workspace">
          {Object.entries(pages).map(([k, label], i) => {
            const Icon = icons[i]
            return (
              <button
                key={k}
                className={page === k ? 'selected' : ''}
                aria-current={page === k ? 'page' : undefined}
                onClick={() => {
                  go(k as Page)
                  setArchive(false)

                  setError('')
                  setBubble('')
                }}
              >
                <Icon size={19} strokeWidth={1.65} />
                {label}
              </button>
            )
          })}
        </nav>
      </aside>
      <main>
        <div className="bar">
          <button className="crumb" onClick={() => go('dashboard')}>
            <House />
            {home ? 'Founder Workspace' : 'Swizzle HQ'}　/　<b>{pages[page]}</b>
          </button>
          <label className="find">
            <Search />
            <input
              id="find"
              placeholder="Search or run a command (⌘K)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <button
            className="profiles"
            aria-label="Account"
            onClick={() => setMenu(menu === 'account' ? '' : 'account')}
          >
            {people.map((n) => (
              <span
                key={n}
                className={n === member ? 'current' : ''}
                title={n === member ? 'Signed in as ' + member : n}
              >
                <Face name={n} />
              </span>
            ))}
          </button>
          <button
            aria-label="Activity"
            className="bell"
            onClick={() => setMenu(menu === 'feed' ? '' : 'feed')}
          >
            <Bell />
          </button>
          <button
            className="primary"
            onClick={() =>
              finance
                ? document.getElementById('run')?.click()
                : add(
                    page === 'resep'
                      ? 'resep'
                      : page === 'referensi'
                        ? 'ide'
                        : 'roadmap',
                  )
            }
          >
            <Plus />
            {finance
              ? 'Run scenario'
              : page === 'resep'
                ? 'New recipe'
                : page === 'referensi'
                  ? 'New decision'
                  : 'Add task'}
          </button>
          <button
            className="primary drop"
            aria-label="Quick actions"
            onClick={() => setMenu(menu === 'add' ? '' : 'add')}
          >
            <ChevronDown />
          </button>
          {menu && (
            <div className="pop panel">
              {menu === 'feed' ? (
                <Feed all items={activeItems} open={inspect} />
              ) : menu === 'account' ? (
                <>
                  <h2>
                    <Face name={member} /> {member}
                  </h2>
                  <p>{account}</p>
                  <button onClick={logout}>
                    <LogOut /> Sign out
                  </button>
                </>
              ) : (
                ['resep', 'referensi', 'ide', 'roadmap', 'operations'].map(
                  (k) => (
                    <button
                      key={k}
                      onClick={() => {
                        setMenu('')
                        add(k)
                      }}
                    >
                      ＋ {pages[k as Page]}
                    </button>
                  ),
                )
              )}
            </div>
          )}
        </div>
        {member && search && (
          <section className="panel">
            {rows(
              activeItems
                .filter(
                  (x) =>
                    !x.book &&
                    [x.title, x.note, x.tags]
                      .join(' ')
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                )
                .slice(0, 10),
              'No results',
            )}
          </section>
        )}
        {!finance && (
          <header>
            <div>
              <h1>
                {home
                  ? (hour < 12
                      ? 'Morning'
                      : hour < 18
                        ? 'Afternoon'
                        : 'Evening') +
                    ', ' +
                    member +
                    '.'
                  : pages[page]}
                <i className="rays" />
              </h1>
              <p>
                {home
                  ? new Date().toLocaleDateString('en-US', {
                      timeZone: 'Asia/Jakarta',
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    }) + '　·　Swizzle HQ — Founder Command Center'
                  : {
                      resep:
                        'Create, test, and refine Swizzle’s smoothie recipes.',
                      referensi:
                        'Visual and creative references for Swizzle — recipes, cart, packaging, and brand world.',
                      roadmap:
                        'Turn our launch plan into action. Collaborate, track progress, and get Swizzle ready for launch.',
                      ide: 'Record choices and review proposals together.',
                      brand: 'Shared artwork, colors and visual identity.',
                      notes:
                        'A shared space for ideas, reminders, and anything in between.',
                      operations: 'Track real sales, expenses and cash flow.',
                    }[page]}
              </p>
              {home && (
                <div className="team">
                  {people.map((n) => (
                    <button key={n} onClick={() => setMenu('account')}>
                      <Face name={n} /> {n}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="header-actions">
              {home ? (
                <>
                  <button onClick={() => add('resep')}>
                    <FlaskConical />
                    New recipe
                  </button>
                  <button onClick={() => go('financial')}>
                    <ChartNoAxesColumn />
                    Edit assumptions
                  </button>
                </>
              ) : (
                <button className="primary" onClick={() => add(page)}>
                  <Plus />
                  {
                    {
                      resep: 'New recipe',
                      referensi: 'Add reference',
                      roadmap: 'New task',
                      ide: 'Add decision',
                      operations: 'Log entry',
                      brand: 'Add asset',
                      notes: 'New note',
                    }[page]
                  }
                </button>
              )}
            </div>
          </header>
        )}
        {bubble && (
          <div role="status" className="notice">
            {bubble}
            <button onClick={() => setBubble('')}>×</button>
          </div>
        )}
        {!edit && error && (
          <div role="alert" className="error">
            {error}
          </div>
        )}
        {home && (
          <Overview
            tasks={milestones}
            items={activeItems}
            open={inspect}
            go={go}
            pictures={pictures}
            projection={projection}
            toggle={(x) => saveChange(x, { status: 'Complete' })}
          />
        )}
        {['roadmap', 'referensi', 'resep'].includes(page) && (
          <Boards
            key={page}
            kind={page}
            trash={items.filter((x) => x.kind === 'roadmap' && x.deletedAt)}
            items={
              page === 'roadmap'
                ? milestones
                : items.filter((x) => x.kind === page)
            }
            pictures={pictures}
            open={open}
            member={member}
            update={saveChange}
          />
        )}
        {page === 'ide' && (
          <div className="decisions">
            {decisionCategories.map((category, index) => {
              const Icon = decisionIcons[index]
              const choices = items.filter(
                (item) => item.kind === 'ide' && item.category === category,
              )
              return (
                <section className="panel decision" key={category}>
                  <div className="decision-heading">
                    <span>
                      <Icon size={22} />
                    </span>
                    <h2>{category}</h2>
                    <button
                      aria-label={'Add ' + category.toLowerCase() + ' decision'}
                      onClick={() => open({ ...blank('ide'), category })}
                    >
                      <Plus size={17} />
                    </button>
                  </div>
                  {choices.length ? (
                    choices.map((choice) => (
                      <button
                        className="row"
                        key={choice.id}
                        onClick={() => open(choice)}
                      >
                        <span>
                          <strong>
                            {tag(choice)} {choice.decision || choice.title}
                          </strong>
                          {choice.decision && <small>{choice.title}</small>}
                        </span>
                        <ArrowUpRight size={16} />
                      </button>
                    ))
                  ) : (
                    <p>No decision yet.</p>
                  )}
                </section>
              )
            })}
          </div>
        )}
        {page === 'financial' && (
          <Studio
            versions={versions}
            busy={busy}
            save={async (book) => {
              if (!db || !member || busy) return false
              setBusy(true)
              setError('')
              const item = {
                ...record(blank('financial'), member, 'updated'),
                title: 'Financial forecast',
                book,
                author: member,
              }
              try {
                const { error } = await db
                  .from('items')
                  .insert({ id: item.id, data: item })
                if (error) throw error
                setItems((prev) => [...prev, item])
                setBubble('Shared forecast saved.')
                return true
              } catch {
                setError('Could not save forecast. Try again.')
                return false
              } finally {
                setBusy(false)
              }
            }}
          />
        )}
        {page === 'operations' && (
          <div className="stack">
            <div className="tiles">
              {Object.entries({
                'Net sales': total('Sale'),
                Expenses: total('Expense'),
                'Net cash': total('Sale') - total('Expense'),
              }).map(([label, v]) => (
                <section key={label} className="panel">
                  {label}
                  <h2>{money(v)}</h2>
                </section>
              ))}
            </div>
            <section className="panel">
              <h2>Actual transactions · all time</h2>
              <label className="inline">
                <input
                  type="checkbox"
                  checked={archive}
                  onChange={(e) => setArchive(e.target.checked)}
                />
                Archived
              </label>
              {logs
                .filter((x) => x.archived === archive)
                .sort((a, b) => b.deadline.localeCompare(a.deadline))
                .map((x) => (
                  <button className="row" key={x.id} onClick={() => open(x)}>
                    <span>
                      {x.title}
                      <small>
                        {x.deadline} · {x.category} · {x.location}
                      </small>
                    </span>
                    {x.quantity} × {money(x.amount || 0)}
                  </button>
                ))}
            </section>
          </div>
        )}
        {page === 'notes' && (
          <div className="stack">
            <div className="tools">
              <input
                type="search"
                aria-label="Search notes"
                placeholder="Search notes…"
                style={{ maxWidth: 400 }}
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
              />
              <label className="inline">
                <input
                  type="checkbox"
                  checked={archive}
                  onChange={(e) => setArchive(e.target.checked)}
                />
                Archived
              </label>
            </div>
            <div className="tiles notesGrid">
              {!archive && (
                <button className="panel compose" onClick={() => add('notes')}>
                  <NotebookPen /> Write a note…
                </button>
              )}
              {notes.map((n) => (
                <button className="panel" key={n.id} onClick={() => open(n)}>
                  <strong>
                    {n.pinned ? '★ ' : ''}
                    {n.title}
                  </strong>
                  <p>{n.note.trim().slice(n.title.length).trim()}</p>
                  <small>
                    {n.history?.at(-1)?.actor || n.author} ·{' '}
                    {dateLabel(n.updated || n.created)}
                  </small>
                </button>
              ))}
            </div>
            {!notes.length && (archive || noteSearch) && (
              <p>No matching notes.</p>
            )}
          </div>
        )}
        {page === 'brand' && (
          <div className="stack">
            <div className="tools">
              <button
                aria-pressed={showBrandTrash}
                onClick={() => setShowBrandTrash(!showBrandTrash)}
              >
                {showBrandTrash
                  ? 'Back to Brand Kit'
                  : 'Trash (' + brandTrash.length + ')'}
              </button>
            </div>
            {showBrandTrash ? (
              <section className="panel taskTrash">
                <h2>Deleted assets</h2>
                {brandTrash.length === 0 && <p>Trash is empty.</p>}
                {brandTrash.map((asset) => (
                  <div key={asset.id} className="row">
                    <strong>{asset.title}</strong>
                    <button
                      disabled={busy}
                      onClick={() => moveBrandAsset(asset, true)}
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </section>
            ) : (
              <>
                <section className="panel">
                  <h2>Manrope · Proposed visual identity</h2>
                  {['#143D29', '#D8FF52', '#FAFAF7'].map((c) => (
                    <button
                      key={c}
                      style={{
                        background: c,
                        color: c === '#143D29' ? 'white' : 'black',
                      }}
                      onClick={async () => {
                        await navigator.clipboard.writeText(c)
                        setBubble('Color copied')
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </section>
                <h2>Shared assets</h2>
                <div className="tiles">
                  {activeItems.filter((asset) => asset.kind === 'brand' && !asset.id.startsWith('brand-concept-')).map((asset) => (
                    <article className="card brand-asset" key={asset.id}>
                      <button className="brand-asset-preview" onClick={() => open(asset)} aria-label={'Open ' + asset.title}>
                        {asset.photos?.[0] && pictures[asset.photos[0]] ? (
                          <img src={pictures[asset.photos[0]]} alt={asset.title} />
                        ) : (
                          <span>{asset.photos?.length ? 'Loading image…' : 'No image'}</span>
                        )}
                      </button>
                      <div className="card-copy">
                        <h2>{asset.title}</h2>
                        {asset.status && <p>{asset.status}</p>}
                        {asset.photos?.map((path, index) => (
                          <button key={path} disabled={!!downloadingPhoto} onClick={() => downloadBrandPhoto(asset, path, index)}>
                            {downloadingPhoto === path ? 'Downloading…' : asset.photos.length > 1 ? 'Download image ' + (index + 1) : 'Download image'}
                          </button>
                        ))}{' '}
                        <button onClick={() => open(asset)}>Edit</button>{' '}
                        <button disabled={busy} onClick={() => moveBrandAsset(asset)}>Delete asset</button>
                      </div>
                    </article>
                  ))}
                </div>
                <h2>Concept artwork · download originals</h2>
                <div className="tiles">
                  {[
                    'strawban',
                    'mango-banana',
                    'choco-banana',
                    'matcha',
                    'mobile-cart',
                    'takeaway-cups',
                  ]
                    .filter(
                      (name) =>
                        !brandTrash.some(
                          (asset) => asset.id === 'brand-concept-' + name,
                        ),
                    )
                    .map((n) => (
                      <div className="card" key={n}>
                        <a download href={'/concepts/' + n + '.png'}>
                          <Image
                            width={512}
                            height={512}
                            alt={n}
                            src={'/concepts/' + n + '.png'}
                          />
                          <div className="card-copy">{n} ↓</div>
                        </a>
                        <a className="brand-download" download href={'/concepts/' + n + '.png'}>Download image</a>{' '}
                        <button
                          disabled={busy}
                          aria-label={'Delete artwork ' + n}
                          onClick={() =>
                            moveBrandAsset(
                              items.find(
                                (asset) => asset.id === 'brand-concept-' + n,
                              ) ?? {
                                ...blank('brand'),
                                id: 'brand-concept-' + n,
                                title: n,
                              },
                            )
                          }
                        >
                          Delete artwork
                        </button>
                      </div>
                    ))}
                </div>
              </>
            )}
          </div>
        )}
      </main>
      {edit && (
        <div className="overlay">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Item details"
          >
            <div className="modal-title">
              <h2>
                {edit.kind === 'notes'
                  ? edit.author
                    ? 'Edit note'
                    : 'New note'
                  : edit.title ||
                    {
                      referensi: 'Add reference',
                      resep: 'Add recipe',
                      roadmap: 'Add milestone',
                      ide: 'Add decision',
                      operations: 'Log entry',
                      brand: 'Add asset',
                      notes: 'New note',
                    }[edit.kind]}
              </h2>
              <button
                disabled={busy}
                onClick={() => {
                  setEdit(null)
                  setError('')
                }}
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <form onSubmit={persist}>
              {error && (
                <div role="alert" className="error">
                  {error}
                </div>
              )}
              {edit.kind === 'referensi' && edit.category !== 'Design' && (
                <label>
                  Link
                  <input
                    type="url"
                    placeholder="Paste a TikTok or Instagram link"
                    value={edit.url}
                    onChange={(e) => {
                      patch({ url: e.target.value })
                      setDuplicate(false)
                    }}
                  />
                </label>
              )}
              {edit.kind !== 'notes' && (
                <label>
                  {edit.kind === 'resep'
                    ? 'Recipe name'
                    : edit.kind === 'referensi' &&
                        edit.category !== 'Design' &&
                        socialPlatform(edit.url)
                      ? 'Title (optional)'
                      : 'Title'}
                  <input
                    required={
                      edit.kind !== 'referensi' ||
                      edit.category === 'Design' ||
                      !socialPlatform(edit.url)
                    }
                    value={edit.title}
                    onChange={(e) => patch({ title: e.target.value })}
                  />
                </label>
              )}
              {statuses[edit.kind] && (
                <label>
                  Status
                  <select
                    value={edit.status}
                    onChange={(e) => patch({ status: e.target.value })}
                  >
                    {statuses[edit.kind].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              )}
              {['referensi', 'ide'].includes(edit.kind) && (
                <label>
                  Category
                  <select
                    value={edit.category}
                    onChange={(e) => patch({ category: e.target.value })}
                  >
                    {(edit.kind === 'referensi'
                      ? categories
                      : decisionCategories
                    ).map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              )}
              {edit.kind === 'operations' && (
                <>
                  <label>
                    Type
                    <select
                      value={edit.category}
                      onChange={(e) => patch({ category: e.target.value })}
                    >
                      <option>Sale</option>
                      <option>Expense</option>
                    </select>
                  </label>
                  <label>
                    Date
                    <input
                      required
                      type="date"
                      value={edit.deadline}
                      onChange={(e) => patch({ deadline: e.target.value })}
                    />
                  </label>
                  {(['quantity', 'amount', 'fee'] as const).map((k, i) => (
                    <label key={k}>
                      {['Quantity', 'Unit price (IDR)', 'Total fees (IDR)'][i]}
                      <input
                        type="number"
                        min={i ? 0 : 1}
                        required
                        value={edit[k] ?? ''}
                        onChange={(e) =>
                          patch({
                            [k]:
                              e.target.value === ''
                                ? undefined
                                : Number(e.target.value),
                          })
                        }
                      />
                    </label>
                  ))}
                  <label>
                    Cart / location
                    <input
                      value={edit.location || ''}
                      onChange={(e) => patch({ location: e.target.value })}
                    />
                  </label>
                  <label>
                    Payment method
                    <input
                      value={edit.payment || ''}
                      onChange={(e) => patch({ payment: e.target.value })}
                    />
                  </label>
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={edit.archived}
                      onChange={(e) => patch({ archived: e.target.checked })}
                    />
                    Archive
                  </label>
                </>
              )}
              {edit.kind === 'roadmap' && (
                <label>
                  Owner
                  <select
                    value={edit.pic}
                    onChange={(e) => patch({ pic: e.target.value })}
                  >
                    <option value="">Unassigned</option>
                    {people.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              )}
              {edit.kind === 'roadmap' && (
                <label>
                  Start date (optional)
                  <input
                    type="date"
                    value={edit.startDate || ''}
                    onChange={(e) => patch({ startDate: e.target.value })}
                  />
                </label>
              )}
              {edit.kind === 'roadmap' && (
                <label>
                  Deadline
                  <input
                    required
                    type="date"
                    value={edit.deadline}
                    onChange={(e) => patch({ deadline: e.target.value })}
                  />
                </label>
              )}
              {edit.kind === 'notes' ? (
                <>
                  <textarea
                    className="freeNote"
                    autoFocus
                    aria-label="Note"
                    placeholder="Write anything… The first line becomes the title."
                    value={edit.note}
                    onChange={(e) => patch({ note: e.target.value })}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault()
                        e.currentTarget.form?.requestSubmit()
                      }
                    }}
                  />
                  <div className="tools">
                    <label className="inline">
                      <input
                        type="checkbox"
                        checked={!!edit.pinned}
                        onChange={(e) => patch({ pinned: e.target.checked })}
                      />
                      Pin to top
                    </label>
                    {edit.author && (
                      <label className="inline">
                        <input
                          type="checkbox"
                          checked={edit.archived}
                          onChange={(e) =>
                            patch({ archived: e.target.checked })
                          }
                        />
                        Archive
                      </label>
                    )}
                  </div>
                </>
              ) : (
                <label>
                  {edit.kind === 'roadmap' ? 'Description' : 'Notes'}
                  <textarea
                    value={edit.note}
                    onChange={(e) => patch({ note: e.target.value })}
                  />
                </label>
              )}
              {['referensi', 'brand', 'resep', 'roadmap'].includes(
                edit.kind,
              ) && (
                <>
                  {edit.category !== 'Design' && safeUrl(edit.url) && (
                    <a href={edit.url} target="_blank" rel="noreferrer">
                      Open link ↗
                    </a>
                  )}
                  <label>
                    Tags
                    <input
                      value={edit.tags || ''}
                      onChange={(e) => patch({ tags: e.target.value })}
                    />
                  </label>
                  {edit.kind === 'referensi' && edit.author && (
                    <button
                      type="button"
                      onClick={() =>
                        open({
                          ...blank('ide'),
                          title: edit.title,
                          links: [edit.id],
                          category:
                            edit.category === 'Cart' ? 'Cart' : 'Design',
                        })
                      }
                    >
                      Propose decision from saved reference ↗
                    </button>
                  )}
                  <label>
                    {edit.category === 'Design'
                      ? 'Photos'
                      : 'Photos (optional)'}{' '}
                    · Up to 5 MB each
                    <input
                      type="file"
                      multiple
                      accept={imageTypes.join(',')}
                      onChange={(e) => {
                        const chosen = Array.from(e.target.files || [])
                        if (
                          chosen.some(
                            (f) =>
                              !imageTypes.includes(f.type) || f.size > bytes,
                          )
                        ) {
                          setError(
                            'Choose JPEG, PNG, WebP, GIF or AVIF images up to 5 MB each.',
                          )
                          setFiles([])
                          e.target.value = ''
                          return
                        }
                        setError('')
                        setFiles(chosen)
                      }}
                    />
                  </label>
                  <div className="photos">
                    {edit.photos.map((p, i) => (
                      <div key={p + i}>
                        <button
                          type="button"
                          onClick={() => setPhoto(src(p))}
                          disabled={!src(p)}
                          aria-label={'Enlarge photo ' + (i + 1)}
                          style={{
                            backgroundImage: src(p)
                              ? 'url(' + src(p) + ')'
                              : undefined,
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            patch({
                              photos: edit.photos.filter((_, n) => n !== i),
                            })
                          }
                        >
                          Remove photo
                        </button>
                      </div>
                    ))}
                  </div>
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={edit.archived}
                      onChange={(e) => patch({ archived: e.target.checked })}
                    />{' '}
                    Archive
                  </label>
                  {edit.author && (
                    <small>
                      Added by {edit.author} · {dateLabel(edit.created)}
                    </small>
                  )}
                </>
              )}
              {edit.kind === 'ide' && (
                <label>
                  Choice
                  <input
                    required={edit.status === 'Final'}
                    value={edit.decision}
                    onChange={(e) => patch({ decision: e.target.value })}
                  />
                </label>
              )}
              {edit.kind === 'resep' && (
                <>
                  <label>
                    Servings
                    <input
                      type="number"
                      min="1"
                      required
                      value={edit.servings}
                      onChange={(e) =>
                        patch({ servings: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label>
                    Method
                    <textarea
                      value={edit.steps}
                      onChange={(e) => patch({ steps: e.target.value })}
                    />
                  </label>
                  <h3>Ingredients</h3>
                  {edit.ingredients.map((ingredient, i) => (
                    <div className="ingredient" key={i}>
                      {(['name', 'amount', 'unit', 'note'] as const).map(
                        (field, n) => (
                          <input
                            key={field}
                            aria-label={
                              [
                                'Ingredient',
                                'Amount',
                                'Unit',
                                'Ingredient notes',
                              ][n]
                            }
                            placeholder={
                              ['Ingredient', 'Amount', 'Unit', 'Notes'][n]
                            }
                            required={field !== 'note'}
                            type={field === 'amount' ? 'number' : 'text'}
                            min={field === 'amount' ? 0 : undefined}
                            step={field === 'amount' ? 'any' : undefined}
                            value={ingredient[field]}
                            onChange={(e) =>
                              patch({
                                ingredients: edit.ingredients.map(
                                  (row, index) =>
                                    index === i
                                      ? {
                                          ...row,
                                          [field]:
                                            field === 'amount'
                                              ? Number(e.target.value)
                                              : e.target.value,
                                        }
                                      : row,
                                ),
                              })
                            }
                          />
                        ),
                      )}
                      <button
                        type="button"
                        disabled={i === 0}
                        aria-label="Move ingredient up"
                        onClick={() => {
                          const list = [...edit.ingredients]
                          ;[list[i - 1], list[i]] = [list[i], list[i - 1]]
                          patch({ ingredients: list })
                        }}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        aria-label="Remove ingredient"
                        onClick={() =>
                          patch({
                            ingredients: edit.ingredients.filter(
                              (_, n) => n !== i,
                            ),
                          })
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      patch({
                        ingredients: [
                          ...edit.ingredients,
                          { name: '', amount: 0, unit: '', note: '' },
                        ],
                      })
                    }
                  >
                    ＋ Ingredients
                  </button>
                  <div className="tiles">
                    {(
                      ['ingredientCost', 'packagingCost', 'price'] as const
                    ).map((key, i) => (
                      <label key={key}>
                        {['Batch cost', 'Packaging / cup', 'Price / cup'][i]}
                        <input
                          type="number"
                          min="0"
                          value={edit[key] ?? ''}
                          onChange={(e) =>
                            patch({
                              [key]:
                                e.target.value === ''
                                  ? undefined
                                  : Number(e.target.value),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  {edit.servings > 0 &&
                    edit.ingredientCost != null &&
                    edit.packagingCost != null && (
                      <p>
                        Cost per serving ·{' '}
                        {money(
                          edit.ingredientCost / edit.servings +
                            edit.packagingCost,
                        )}{' '}
                        {edit.price
                          ? ' · Margin ' +
                            (
                              100 *
                              (1 -
                                (edit.ingredientCost / edit.servings +
                                  edit.packagingCost) /
                                  edit.price)
                            ).toFixed(1) +
                            '%'
                          : ''}
                      </p>
                    )}
                  <h3>Test history</h3>
                  {edit.trials.map((t, i) => (
                    <div className="trial" key={i}>
                      <strong>
                        {dateLabel(t.date)} · {t.author}
                      </strong>
                      <p>
                        {t.ingredients
                          .map((a) => a.name + ' ' + a.amount + ' ' + a.unit)
                          .join(' · ')}
                      </p>
                      <p>{t.result}</p>
                      {t.next && <p>Next test: {t.next}</p>}
                    </div>
                  ))}
                  <label className="inline">
                    <input
                      type="checkbox"
                      checked={trial}
                      onChange={(e) => setTrial(e.target.checked)}
                    />{' '}
                    Record a test with these measurements
                  </label>
                  {trial && (
                    <>
                      <label>
                        Date
                        <input
                          required
                          type="date"
                          value={testDate}
                          onChange={(e) => setTestDate(e.target.value)}
                        />
                      </label>
                      <label>Sensory scores · optional, out of 10</label>
                      <div className="tiles">
                        {['Taste', 'Texture', 'Aroma', 'Overall'].map(
                          (name) => (
                            <label key={name}>
                              {name}
                              <input
                                type="number"
                                min="0"
                                max="10"
                                step=".1"
                                value={scores[name] ?? ''}
                                onChange={(e) => {
                                  const next = { ...scores }
                                  if (!e.target.value) delete next[name]
                                  else next[name] = +e.target.value
                                  setScores(next)
                                }}
                              />
                            </label>
                          ),
                        )}
                      </div>
                      <label>
                        Results
                        <textarea
                          required
                          value={result}
                          onChange={(e) => setResult(e.target.value)}
                        />
                      </label>
                      <label>
                        Changes for the next test
                        <textarea
                          value={next}
                          onChange={(e) => setNext(e.target.value)}
                        />
                      </label>
                    </>
                  )}
                </>
              )}
              {['resep', 'ide'].includes(edit.kind) && (
                <label>
                  Related items
                  <select
                    multiple
                    value={edit.links}
                    onChange={(e) =>
                      patch({
                        links: Array.from(
                          e.target.selectedOptions,
                          (o) => o.value,
                        ),
                      })
                    }
                  >
                    {activeItems
                      .filter(
                        (x) =>
                          x.kind === 'referensi' ||
                          (edit.kind === 'ide' &&
                            ['resep', 'roadmap'].includes(x.kind)),
                      )
                      .map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              {edit.links.map((id) => {
                const related = activeItems.find((x) => x.id === id)
                return related ? (
                  <button key={id} type="button" onClick={() => open(related)}>
                    {related.title} ↗
                  </button>
                ) : null
              })}
              <button className="primary form-save" disabled={busy}>
                {busy ? 'Saving…' : 'Save'}
              </button>
            </form>
          </section>
        </div>
      )}
      {photo && (
        <div className="overlay lightbox" onClick={() => setPhoto('')}>
          <button aria-label="Close photo">×</button>
          <div
            role="img"
            aria-label="Reference photo"
            style={{ backgroundImage: 'url(' + photo + ')' }}
          />
        </div>
      )}
    </div>
  )
}
