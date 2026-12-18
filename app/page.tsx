'use client'
import Image from 'next/image'
import strawbanCover from '../public/recipes/strawban.webp'
import {useEffect,useState,type FormEvent} from 'react'
import {LayoutDashboard, ChartNoAxesCombined, Pencil, Images, FlaskConical, Route, BadgeCheck, ArrowUpRight, Plus, Wine, ShoppingCart, Palette, Utensils, LogOut} from 'lucide-react'
import {launchPlan} from './launch-plan'
import {MilestoneControls} from './milestone-controls'
import {AmbientLight} from './ambient-light'
import {createClient} from '@supabase/supabase-js'
import {blank,categories,dateLabel,late,normalize,statuses,today,type Item} from './data'

const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const db=url&&key?createClient(url,key):null
const pages={dashboard:'Dashboard',referensi:'References',resep:'Recipe Lab',roadmap:'Roadmap',ide:'Final Decision',financial:'Financial Modeling'}
type Page=keyof typeof pages
const icons=[LayoutDashboard,Images,FlaskConical,Route,BadgeCheck,ChartNoAxesCombined]
const decisionIcons=[Utensils,FlaskConical,ShoppingCart,Palette]
const decisionCategories=['Menu','Recipe','Cart','Design']
const people=['Jefri','Dhika']
const colors=['#442723','#3e3222','#313526','#3e2d39','#382c25','#2e3a32']
const bytes=5*1024*1024
const imageTypes=['image/jpeg','image/png','image/webp','image/gif','image/avif']
const safeUrl=(value:string)=>{try{return ['http:','https:'].includes(new URL(value).protocol)}catch{return false}}

function socialPlatform(value:string){
 if(!safeUrl(value))return null
 const host=new URL(value).hostname.replace(/\.$/,'')
 if(host==='tiktok.com'||host.endsWith('.tiktok.com'))return 'TikTok'
 if(host==='instagram.com'||host.endsWith('.instagram.com'))return 'Instagram'
 return null
}

function SocialLogo({platform}:{platform:'TikTok'|'Instagram'}){
 if(platform==='Instagram')return <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>
 return <svg viewBox="0 0 24 24" width="44" height="44" fill="currentColor" aria-hidden="true"><path d="M16 2c.3 2.4 1.7 4 4 4.4V10a8.3 8.3 0 0 1-4-1.4v6.7a6.7 6.7 0 1 1-6.7-6.7h1.3v3.7a3 3 0 1 0 1.7 2.7V2z"/></svg>
}

export default function Home(){
 const [member,setMember]=useState('')
 const [email,setEmail]=useState('')
 const [password,setPassword]=useState('')
 const [items,setItems]=useState<Item[]>([])
 const [page,setPage]=useState<Page>('dashboard')
 const [edit,setEdit]=useState<Item|null>(null)
 const [bubble,setBubble]=useState('')
 const [error,setError]=useState('')
 const [ready,setReady]=useState(false)
 const [busy,setBusy]=useState(false)
 const [category,setCategory]=useState(categories[0])
 const [query,setQuery]=useState('')
 const [uploader,setUploader]=useState('')
 const [archive,setArchive]=useState(false)
 const [photo,setPhoto]=useState('')
 const [pictures,setPictures]=useState<Record<string,string>>({})
 const [files,setFiles]=useState<File[]>([])
 const [duplicate,setDuplicate]=useState(false)
 const [trial,setTrial]=useState(false)
 const [result,setResult]=useState('')
 const [next,setNext]=useState('')
 const [testDate,setTestDate]=useState('')
 useEffect(()=>{
  let active=true
  async function load(){
   try{
    if(!db)return
    const {data:{session}}=await db.auth.getSession()
    if(!session)return
    const {data:membership,error:membershipError}=await db.from('members').select('display_name').eq('user_id',session.user.id).maybeSingle()
    if(membershipError)throw membershipError
    if(!membership)throw new Error('This account has no workspace access.')
    const readItems=()=>db!.from('items').select('id, data, updated_at').order('created_at')
    let {data,error}=await readItems()
    if(error)throw error
    const corrections=[
     {title:'Selis',category:'Cart'},
     {title:'Design 1',category:'Design',photos:6},
    ]
    let correctionAttempted=false
    for(const correction of corrections){
     const matches=data.filter(({data:item})=>item.kind==='referensi'&&
      normalize(item).category==='Recipe video'&&item.title.trim()===correction.title&&
      dateLabel(item.created)==='18 Dec 2026'&&
      (correction.photos===undefined||item.photos.length===correction.photos))
     if(matches.length!==1)continue
     const [row]=matches
     const result=await db.from('items')
      .update({data:{...row.data,category:correction.category}})
      .eq('id',row.id).eq('updated_at',row.updated_at)
     correctionAttempted=true
     if(result.error&&active)setError('Could not move a reference. Reload to try again.')
    }
    if(correctionAttempted){
     ({data,error}=await readItems())
     if(error)throw error
    }
    const records:Item[]=data.map(row=>normalize(row.data))
    const existing=new Set(records.map(item=>item.id))
    const missing=launchPlan(membership.display_name).filter(item=>!existing.has(item.id))
    if(missing.length){
     const saved=await db.from('items').upsert(missing.map(item=>({id:item.id,data:item})),{onConflict:'id',ignoreDuplicates:true})
     if(saved.error){
      if(active){setItems(records);setError('Could not add the launch plan. Reload to try again.')}
     }else{
      const refreshed=await db.from('items').select('data').order('created_at')
      if(refreshed.error)throw refreshed.error
      if(active)setItems(refreshed.data.map(row=>normalize(row.data)))
     }
    }
    if(active){
     setMember(membership.display_name)
     if(!missing.length)setItems(records)
    }
   }catch(e){if(active)setError(e instanceof Error?e.message:'Could not load the workspace. Reload and try again.')}
   finally{if(active)setReady(true)}
  }
  void load()
  return ()=>{active=false}
 },[])
 useEffect(()=>{
  if(!db)return
  const storage=db.storage.from('swizzle')
  const paths=[...new Set(items.flatMap(item=>item.photos))]
  let active=true
  async function refresh(){
   if(!paths.length)return
   const {data}=await storage.createSignedUrls(paths,3600)
   if(active&&data)setPictures(Object.fromEntries(data.filter(p=>p.signedUrl).map(p=>[p.path,p.signedUrl])))
  }
  void refresh()
  const timer=setInterval(refresh,3000000)
  return ()=>{active=false;clearInterval(timer)}
 },[items])
 function open(item:Item){
  setEdit(structuredClone(item));setFiles([]);setError('');setDuplicate(false);setTrial(false);setResult('');setNext('');setTestDate(today())
 }
 async function updateMilestone(item:Item,changes:Pick<Partial<Item>,'status'|'outcome'>){
  if(!db||!member)throw new Error('Sign in to update milestones.')
  const updated={...item,...changes,updated:new Date().toISOString()}
  let update=db.from('items').update({data:updated}).eq('id',item.id)
  update=item.updated===undefined?update.is('data->>updated',null):update.eq('data->>updated',item.updated)
  const {data,error}=await update.select('id').maybeSingle()
  if(error)throw new Error('Could not save. Try again.')
  if(!data)throw new Error('This milestone changed. Reload and try again.')
  setItems(items=>items.map(entry=>entry.id===item.id?updated:entry))
 }
 function patch(changes:Partial<Item>){setEdit(previous=>previous?{...previous,...changes}:null)}
 async function persist(event:FormEvent){
  event.preventDefault()
  if(!edit||busy)return
  setError('')
  const photoOnly=edit.kind==='referensi'&&edit.category==='Design'
  const address=photoOnly?'':edit.url.trim()
  const platform=edit.kind==='referensi'?socialPlatform(address):null
  const title=edit.title.trim()||(platform?platform+' reference':'')
  if(photoOnly&&!edit.photos.length&&!files.length){setError('Add at least one design photo.');return}
  if(edit.kind==='roadmap'&&edit.startDate&&edit.startDate>edit.deadline){setError('The start date must be on or before the deadline.');return}
  if(!title){setError('Enter a title.');return}
  if(edit.kind==='ide'&&!edit.decision.trim()){setError('Enter the final choice.');return}
  if(address&&!safeUrl(address)){setError('Enter a valid HTTP or HTTPS URL.');return}
  if(address&&!duplicate&&items.some(item=>item.id!==edit.id&&item.category!=='Design'&&item.url===address)){
   setDuplicate(true);setError('This URL already exists. Select Save again to keep a separate entry.');return
  }
  if(trial&&(!result.trim()||!testDate)){setError('Enter the test date and results.');return}
  setBusy(true)
  try{
   const actor=member
   const uploads=await Promise.all(files.map(async file=>{
    if(!db||!member)throw new Error('Sign in before uploading photos.')
    const path=crypto.randomUUID()
    const {error}=await db.storage.from('swizzle').upload(path,file,{contentType:file.type})
    if(error)throw new Error(error.message)
    return path
   }))
   const item={...edit,title,url:address,photos:[...edit.photos,...uploads],author:edit.author||actor,updated:new Date().toISOString(),
    trials:trial?[...edit.trials,{date:testDate,author:actor,ingredients:structuredClone(edit.ingredients),result,next}]:edit.trials}
   const all=items.some(x=>x.id===item.id)?items.map(x=>x.id===item.id?item:x):[...items,item]
   if(db&&member){
    const response=items.some(x=>x.id===item.id)?await db.from('items').update({data:item}).eq('id',item.id).select('id').single():await db.from('items').insert({id:item.id,data:item})
    if(response.error)throw new Error(response.error.message)
   }else throw new Error('Sign in to save changes.')
   setItems(all);setEdit(null);setBubble('Saved.')
  }catch(e){setError(e instanceof Error?e.message:'Could not save. Try again.')}
  finally{setBusy(false)}
 }
 async function login(event:FormEvent){
  event.preventDefault()
  if(!db)return
  setBusy(true);setError('')
  const {error}=await db.auth.signInWithPassword({email,password})
  setBusy(false)
  if(error)setError('Check your email and password.')
  else window.location.reload()
 }
 const milestones=items.filter(x=>x.kind==='roadmap').sort((a,b)=>a.deadline.localeCompare(b.deadline))
 const completed=milestones.filter(x=>x.status==='Complete').length
 const overdue=milestones.filter(late)
 const working=milestones.filter(x=>x.status==='In progress'&&!late(x))
 const testing=items.filter(x=>x.kind==='resep'&&x.status==='Testing')
 const latest=items.filter(x=>x.kind==='referensi'&&!x.archived).sort((a,b)=>b.created.localeCompare(a.created))
 const src=(value:string)=>pictures[value]
 const tag=(x:Item)=><span className={'tag '+(late(x)?'red':x.status==='Complete'||x.status==='Ready to sell'?'green':x.status==='In progress'||x.status==='Testing'?'amber':'')}>{late(x)?'! Overdue':x.status==='Complete'?'✓ Complete':x.status||x.category}</span>
 const rows=(list:Item[],fallback:string)=><>{list.length?list.map(x=><button className="row" key={x.id} onClick={()=>open(x)}><span><strong>{x.title}</strong><small>{x.deadline?[dateLabel(x.deadline),x.pic].filter(Boolean).join(' · '):x.kind==='referensi'?dateLabel(x.created)+' · '+x.author:x.ingredients.length+' ingredients'}</small></span>{tag(x)}</button>):<p className="muted">{fallback}</p>}</>
 const upcoming=milestones.filter(x=>x.status!=='Complete'&&!late(x))
 const nextMilestone=upcoming[0]
 const launchPercent=milestones.length?Math.round(completed/milestones.length*100):0
 const add=(kind:string)=>open(kind==='referensi'&&page==='referensi'?{...blank(kind),category}:blank(kind))
 return <div className="shell"><AmbientLight/><aside>
 <div className="brand" aria-label="Swizzle HQ"><span className="brand-star" aria-hidden="true">✳</span><span className="brand-name">swizzle</span><span className="brand-hq">HQ</span></div>
 <nav aria-label="Workspace">{Object.entries(pages).map(([k,label],i)=>{const Icon=icons[i];return <button key={k} className={page===k?'selected':''} aria-current={page===k?'page':undefined} onClick={()=>{setPage(k as Page);setQuery('');setError('');setBubble('')}}><Icon size={19} strokeWidth={1.65}/>{label}</button>})}</nav>
 </aside>
 <main><header><div><h1>{pages[page]}</h1></div><div className="header-actions">{member&&<button title="Sign out" aria-label="Sign out" onClick={async()=>{await db?.auth.signOut();window.location.reload()}}><LogOut size={17}/></button>}{page!=='dashboard'&&page!=='financial'&&ready&&member&&<button className="primary" onClick={()=>add(page)}><Plus size={16}/> {({referensi:'Add reference',resep:'Add recipe',roadmap:'Add milestone',ide:'Add decision'})[page]}</button>}</div></header>
 {bubble&&<div role="status" className="notice">{bubble}<button onClick={()=>setBubble('')}>×</button></div>}
 {!edit&&error&&<div role="alert" className="error">{error}</div>}
 {!ready?<p>Loading workspace…</p>:!db?<section className="panel login"><h2>Workspace setup required</h2><p>Connect Supabase to enable shared access for Jefri and Dhika.</p></section>:!member?<form className="panel login" onSubmit={login}><h2>Sign in</h2><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" disabled={busy}>Sign in</button></form>:<>
 {page==='dashboard'&&<>
 <section className="dashboard-hero" aria-label="Launch overview">
  <Image className="dashboard-hero-photo" src={strawbanCover} alt="" fill sizes="(max-width: 760px) 100vw, 80vw"/>
  <div className="dashboard-hero-content">
   <h2>Launch overview</h2>
   <div className="dashboard-reading"><strong>{launchPercent}%</strong><span>{completed} of {milestones.length}<br/>milestones complete</span></div>
   <progress aria-label="Milestones completed" value={completed} max={milestones.length||1}/>
   <button className="dashboard-roadmap" onClick={()=>setPage('roadmap')}>View roadmap <ArrowUpRight size={16}/></button>
  </div>
 </section>
 <div className="dashboard-stats">
  <section className="dashboard-stat dashboard-next"><Route size={20} aria-hidden="true"/><div><span>Next milestone</span>{nextMilestone?<button onClick={()=>open(nextMilestone)}>{nextMilestone.title}<ArrowUpRight size={14}/></button>:<strong>No upcoming milestones</strong>}{nextMilestone&&<small>{dateLabel(nextMilestone.deadline)}</small>}</div></section>
  <section className="dashboard-stat"><BadgeCheck size={20} aria-hidden="true"/><div><span>In progress</span><strong>{working.length}</strong></div></section>
  <section className="dashboard-stat"><FlaskConical size={20} aria-hidden="true"/><div><span>Recipes in testing</span><strong>{testing.length}</strong></div></section>
 </div>

 <div className="actions">{[['referensi','Add reference'],['resep','Add recipe'],['roadmap','Add milestone']].map(([kind,label])=><button key={kind} onClick={()=>add(kind)}><Plus size={15}/> {label}</button>)}</div>
 <div className="dashboard-grid">
 <section className="panel"><h2>Upcoming milestones</h2>{rows(upcoming.slice(0,4),'No upcoming milestones.')}</section>
 <section className="panel"><h2>Recipes in testing</h2>{rows(testing,'No recipes in testing.')}</section>
 <section className="panel"><h2>Overdue milestones</h2>{rows(overdue,'No overdue milestones.')}</section>
 <section className="panel"><h2>Recent references</h2>{rows(latest.slice(0,4),'No references yet.')}</section>
 </div></>}
 {page==='referensi'&&<><div className="tabs">{categories.map(c=><button key={c} className={category===c?'selected':''} aria-pressed={category===c} onClick={()=>{setCategory(c);setUploader('');setQuery('')}}>{c}</button>)}</div><div className="filters"><input placeholder="Search references" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Contributor" value={uploader} onChange={e=>setUploader(e.target.value)}><option value="">All contributors</option>{[...new Set(items.filter(x=>x.kind==='referensi'&&x.category===category).map(x=>x.author))].map(p=><option key={p}>{p}</option>)}</select><label className="inline"><input type="checkbox" checked={archive} onChange={e=>setArchive(e.target.checked)}/> Archive</label></div></>}
 {(page==='resep'||page==='referensi')&&(()=>{
 const visible=items.filter(x=>x.kind===page&&(page!=='referensi'||(x.archived===archive&&category===x.category&&(!uploader||x.author===uploader)&&[x.title,x.note].join(' ').toLowerCase().includes(query.toLowerCase()))))
 if(page==='referensi')visible.sort((a,b)=>b.created.localeCompare(a.created))
 return visible.length?<div className="cards">{visible.map((x,i)=>{
  const platform=page==='referensi'&&x.category!=='Design'?socialPlatform(x.url):null
  const address=page==='referensi'&&x.category!=='Design'&&safeUrl(x.url)?x.url.trim():null
  const illustrated=x.id==='swizzle-example-strawban-v1'
  const cover=<div className={'cover '+(illustrated?'recipe-cover ':'')+(platform?'social-cover '+platform.toLowerCase():'')} style={platform?undefined:{background:colors[i%colors.length]}}>
   {platform?<><SocialLogo platform={platform}/><span>{platform}</span></>:x.photos[0]&&src(x.photos[0])?<div className="picture" style={{backgroundImage:'url('+src(x.photos[0])+')'}}/>:page==='referensi'?<Images size={38} strokeWidth={1.2}/>:illustrated?<Image src={strawbanCover} alt="Strawberry banana smoothie with fresh fruit" fill sizes="(max-width: 760px) 50vw, 33vw"/>:<Wine size={44} strokeWidth={1.2}/>}
  </div>
  if(page==='referensi')return <article className="card reference-card" key={x.id}>
   {address?<a className="reference-cover" href={address} target="_blank" rel="noopener noreferrer" aria-label={'Open '+x.title}>{cover}</a>:<button type="button" className="reference-cover" aria-label={'View '+x.title} onClick={()=>open(x)}>{cover}</button>}
   <div className="card-copy">
    <div className="reference-tools">{tag(x)}<button type="button" className="reference-edit" onClick={()=>open(x)} aria-label={'Edit '+x.title}><Pencil size={13}/> Edit</button></div>
    <h2>{address?<a href={address} target="_blank" rel="noopener noreferrer">{x.title} <ArrowUpRight size={15}/></a>:x.title}</h2>
    <p>{x.author} · {dateLabel(x.created)}</p>
   </div>
  </article>
  return <button className="card" key={x.id} onClick={()=>open(x)}>{cover}<div className="card-copy">{tag(x)}<h2>{x.title}</h2><p>{x.ingredients.map(y=>y.name).join(' · ')}</p><small>View details ↗</small></div></button>
 })}</div>:<section className="panel empty">No {page==='resep'?'recipes':'references'} yet.</section>

 })()}
 {page==='ide'&&<div className="decisions">{decisionCategories.map((category,index)=>{
 const Icon=decisionIcons[index]
 const choices=items.filter(item=>item.kind==='ide'&&item.category===category)
 return <section className="panel decision" key={category}><div className="decision-heading"><span><Icon size={22}/></span><h2>{category}</h2><button aria-label={'Add '+category.toLowerCase()+' decision'} onClick={()=>open({...blank('ide'),category})}><Plus size={17}/></button></div>
 {choices.length?choices.map(choice=><button className="row" key={choice.id} onClick={()=>open(choice)}><span><strong>{choice.decision||choice.title}</strong>{choice.decision&&<small>{choice.title}</small>}</span><ArrowUpRight size={16}/></button>):<p>No decision yet.</p>}</section>
 })}</div>}
 {page==='financial'&&<section className="panel financial-preview"><div className="financial-icon"><ChartNoAxesCombined size={38} strokeWidth={1.5}/></div><h2>Coming Soon</h2><p>Recipe costs, pricing, and break-even planning.</p></section>}
 {page==='roadmap'&&<section className="panel roadmap-panel">
  <div className="roadmap-progress"><div><h2>{completed} of {milestones.length} complete</h2><progress aria-label="Milestones completed" value={completed} max={milestones.length||1}/></div><dl><div><dt>In progress</dt><dd>{working.length}</dd></div><div><dt>Overdue</dt><dd>{overdue.length}</dd></div></dl></div>
  {milestones.length?<ol className="launch-track">{milestones.map((x,index)=>{
   const month=x.deadline.slice(0,7)
   const firstOfMonth=index===0||month!==milestones[index-1].deadline.slice(0,7)
   return <li key={x.id}>
    {firstOfMonth&&<h3 className="track-month">{new Intl.DateTimeFormat('en',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(x.deadline))}</h3>}
    <div className="track-stop" data-complete={x.status==='Complete'}>
     <span className="track-marker" aria-hidden="true">{String(index+1).padStart(2,'0')}</span>
     <article className="track-card"><button className="track-details" onClick={()=>open(x)} aria-label={'Edit milestone '+x.title}>
      <span className="track-meta"><span>{x.startDate&&x.startDate!==x.deadline?dateLabel(x.startDate)+' – ':''}{dateLabel(x.deadline)}</span>{tag(x)}</span>
      <strong>{x.title}</strong>{x.note&&<p>{x.note}</p>}{x.pic&&<small>{x.pic}</small>}
     </button><MilestoneControls item={x} save={changes=>updateMilestone(x,changes)}/></article>
    </div>
   </li>
  })}</ol>:<p>Add your first milestone to start the roadmap.</p>}
 </section>}

 </>}
 </main>
 {edit&&<div className="overlay"><section className="modal" role="dialog" aria-modal="true" aria-label="Item details"><div className="modal-title"><h2>{edit.title||({referensi:'Add reference',resep:'Add recipe',roadmap:'Add milestone',ide:'Add decision'})[edit.kind]}</h2><button disabled={busy} onClick={()=>{setEdit(null);setError('')}} aria-label="Close">×</button></div>
 <form onSubmit={persist}>
 {error&&<div role="alert" className="error">{error}</div>}
 {edit.kind==='referensi'&&edit.category!=='Design'&&<label>Link<input type="url" placeholder="Paste a TikTok or Instagram link" value={edit.url} onChange={e=>{patch({url:e.target.value});setDuplicate(false)}}/></label>}
 <label>{edit.kind==='resep'?'Recipe name':edit.kind==='referensi'&&edit.category!=='Design'&&socialPlatform(edit.url)?'Title (optional)':'Title'}<input required={edit.kind!=='referensi'||edit.category==='Design'||!socialPlatform(edit.url)} value={edit.title} onChange={e=>patch({title:e.target.value})}/></label>
 {edit.kind!=='ide'&&statuses[edit.kind]&&<label>Status<select value={edit.status} onChange={e=>patch({status:e.target.value})}>{statuses[edit.kind].map(s=><option key={s}>{s}</option>)}</select></label>}
 {['referensi','ide'].includes(edit.kind)&&<label>Category<select value={edit.category} onChange={e=>patch({category:e.target.value})}>{(edit.kind==='referensi'?categories:decisionCategories).map(c=><option key={c}>{c}</option>)}</select></label>}
 {edit.kind==='roadmap'&&<label>Owner<select value={edit.pic} onChange={e=>patch({pic:e.target.value})}><option value="">Unassigned</option>{people.map(p=><option key={p}>{p}</option>)}</select></label>}
 {edit.kind==='roadmap'&&<label>Start date (optional)<input type="date" value={edit.startDate||''} onChange={e=>patch({startDate:e.target.value})}/></label>}
 {edit.kind==='roadmap'&&<label>Deadline<input required type="date" value={edit.deadline} onChange={e=>patch({deadline:e.target.value})}/></label>}
 <label>{edit.kind==='roadmap'?'Description':'Notes'}<textarea value={edit.note} onChange={e=>patch({note:e.target.value})}/></label>
 {edit.kind==='referensi'&&<>

 {edit.category!=='Design'&&safeUrl(edit.url)&&<a href={edit.url} target="_blank" rel="noreferrer">Open link ↗</a>}
 <label>{edit.category==='Design'?'Photos':'Photos (optional)'} · Up to 5 MB each<input type="file" multiple accept={imageTypes.join(',')} onChange={e=>{const chosen=Array.from(e.target.files||[]);if(chosen.some(f=>!imageTypes.includes(f.type)||f.size>bytes)){setError('Choose JPEG, PNG, WebP, GIF or AVIF images up to 5 MB each.');setFiles([]);e.target.value='';return}setError('');setFiles(chosen)}}/></label>
 <div className="photos">{edit.photos.map((p,i)=><div key={p+i}><button type="button" onClick={()=>setPhoto(src(p))} disabled={!src(p)} aria-label={'Enlarge photo '+(i+1)} style={{backgroundImage:src(p)?'url('+src(p)+')':undefined}}/><button type="button" onClick={()=>patch({photos:edit.photos.filter((_,n)=>n!==i)})}>Remove photo</button></div>)}</div>
 <label className="inline"><input type="checkbox" checked={edit.archived} onChange={e=>patch({archived:e.target.checked})}/> Archive reference</label>
 {edit.author&&<small>Added by {edit.author} · {dateLabel(edit.created)}</small>}
 </>}
 {edit.kind==='ide'&&<label>Final choice<input required value={edit.decision} onChange={e=>patch({decision:e.target.value})}/></label>}
 {edit.kind==='resep'&&<>
 <label>Servings<input type="number" min="1" required value={edit.servings} onChange={e=>patch({servings:Number(e.target.value)})}/></label>
 <label>Method<textarea value={edit.steps} onChange={e=>patch({steps:e.target.value})}/></label>
 <h3>Ingredients</h3>
 {edit.ingredients.map((ingredient,i)=><div className="ingredient" key={i}>{(['name','amount','unit','note'] as const).map((field,n)=><input key={field} aria-label={['Ingredient','Amount','Unit','Ingredient notes'][n]} placeholder={['Ingredient','Amount','Unit','Notes'][n]} required={field!=='note'} type={field==='amount'?'number':'text'} min={field==='amount'?0:undefined} step={field==='amount'?'any':undefined} value={ingredient[field]} onChange={e=>patch({ingredients:edit.ingredients.map((row,index)=>index===i?{...row,[field]:field==='amount'?Number(e.target.value):e.target.value}:row)})}/>)}<button type="button" disabled={i===0} aria-label="Move ingredient up" onClick={()=>{const list=[...edit.ingredients];[list[i-1],list[i]]=[list[i],list[i-1]];patch({ingredients:list})}}>↑</button><button type="button" aria-label="Remove ingredient" onClick={()=>patch({ingredients:edit.ingredients.filter((_,n)=>n!==i)})}>×</button></div>)}
 <button type="button" onClick={()=>patch({ingredients:[...edit.ingredients,{name:'',amount:0,unit:'',note:''}]})}>＋ Ingredients</button>
 <h3>Test history</h3>
 {edit.trials.map((t,i)=><div className="trial" key={i}><strong>{dateLabel(t.date)} · {t.author}</strong><p>{t.ingredients.map(a=>a.name+' '+a.amount+' '+a.unit).join(' · ')}</p><p>{t.result}</p>{t.next&&<p>Next test: {t.next}</p>}</div>)}
 <label className="inline"><input type="checkbox" checked={trial} onChange={e=>setTrial(e.target.checked)}/> Record a test with these measurements</label>
 {trial&&<><label>Date<input required type="date" value={testDate} onChange={e=>setTestDate(e.target.value)}/></label><label>Results<textarea required value={result} onChange={e=>setResult(e.target.value)}/></label><label>Changes for the next test<textarea value={next} onChange={e=>setNext(e.target.value)}/></label></>}
 </>}
 {['resep','ide'].includes(edit.kind)&&<label>Related items<select multiple value={edit.links} onChange={e=>patch({links:Array.from(e.target.selectedOptions,o=>o.value)})}>{items.filter(x=>x.kind==='referensi'||(edit.kind==='ide'&&['resep','roadmap'].includes(x.kind))).map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
 {edit.links.map(id=>{const related=items.find(x=>x.id===id);return related?<button key={id} type="button" onClick={()=>open(related)}>{related.title} ↗</button>:null})}
 <button className="primary form-save" disabled={busy}>{busy?'Saving…':'Save'}</button>
 </form></section></div>}
 {photo&&<div className="overlay lightbox" onClick={()=>setPhoto('')}><button aria-label="Close photo">×</button><div role="img" aria-label="Reference photo" style={{backgroundImage:'url('+photo+')'}}/></div>}
 </div>
}
