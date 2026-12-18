'use client'
import {useEffect,useState,type FormEvent} from 'react'
import {createClient} from '@supabase/supabase-js'
import {blank,categories,dateLabel,late,seed,statuses,today,type Item} from './data'

const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const db=url&&key?createClient(url,key):null
const pages={dashboard:'Dasbor',referensi:'Referensi',resep:'Lab Resep',roadmap:'Roadmap',ide:'Ide & Keputusan'}
type Page=keyof typeof pages
const icons=['◫','▧','◉','↗','◇']
const cache='swizzle-demo-v1'
const people=['Jefri','Dhika']
const colors=['#f1cbc0','#f4d8a0','#dce2b3','#e8c9dc','#dbc3ac','#cad6ad']
const bytes=5*1024*1024
const imageTypes=['image/jpeg','image/png','image/webp','image/gif','image/avif']
const readPhoto=(file:File)=>new Promise<string>((resolve,reject)=>{
 const reader=new FileReader()
 reader.onload=()=>resolve(String(reader.result))
 reader.onerror=reject
 reader.readAsDataURL(file)
})
const safeUrl=(value:string)=>{try{return ['http:','https:'].includes(new URL(value).protocol)}catch{return false}}

export default function Home(){
 const [mode,modeSet]=useState<'demo'|'shared'>(db?'shared':'demo')
 const [member,setMember]=useState('')
 const [identity,setIdentity]=useState('Jefri')
 const [email,setEmail]=useState('')
 const [password,setPassword]=useState('')
 const [items,setItems]=useState<Item[]>([])
 const [page,setPage]=useState<Page>('dashboard')
 const [edit,setEdit]=useState<Item|null>(null)
 const [bubble,setBubble]=useState('')
 const [error,setError]=useState('')
 const [ready,setReady]=useState(false)
 const [busy,setBusy]=useState(false)
 const [category,setCategory]=useState('Semua')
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
    if(mode==='demo'){
     let raw=localStorage.getItem(cache)
     if(!raw){raw=JSON.stringify(seed());localStorage.setItem(cache,raw)}
     if(active){setItems(JSON.parse(raw));setMember('')}
     return
    }
    if(!db)return
    const {data:{session}}=await db.auth.getSession()
    if(!session)return
    const {data:membership,error:membershipError}=await db.from('members').select('display_name').eq('user_id',session.user.id).maybeSingle()
    if(membershipError)throw membershipError
    if(!membership)throw new Error('Akun ini belum terdaftar di workspace.')
    const {data,error}=await db.from('items').select('data').order('created_at')
    if(error)throw error
    if(active){setMember(membership.display_name);setItems(data.map(row=>row.data))}
   }catch(e){if(active)setError(e instanceof Error?e.message:'Data gagal dimuat. Coba muat ulang.')}
   finally{if(active)setReady(true)}
  }
  void load()
  return ()=>{active=false}
 },[mode])
 useEffect(()=>{
  if(mode!=='shared'||!db)return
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
 },[items,mode])
 function switchMode(target:'shared'|'demo'){
  setReady(false);setItems([]);setMember('');setPictures({});setEdit(null);setError('');modeSet(target)
 }
 function open(item:Item){
  setEdit(structuredClone(item));setFiles([]);setError('');setDuplicate(false);setTrial(false);setResult('');setNext('');setTestDate(today())
 }
 function patch(changes:Partial<Item>){setEdit(previous=>previous?{...previous,...changes}:null)}
 async function persist(event:FormEvent){
  event.preventDefault()
  if(!edit||busy)return
  setError('')
  const title=edit.title.trim()
  const address=edit.url.trim()
  if(!title){setError('Judul wajib diisi.');return}
  if(address&&!safeUrl(address)){setError('Masukkan URL HTTP atau HTTPS yang lengkap.');return}
  if(address&&!duplicate&&items.some(item=>item.id!==edit.id&&item.url===address)){
   setDuplicate(true);setError('URL ini sudah disimpan. Tekan Simpan lagi jika konteksnya berbeda.');return
  }
  if(edit.kind==='referensi'&&!address&&!edit.photos.length&&!files.length){setError('Tambahkan link atau foto.');return}
  if(trial&&(!result.trim()||!testDate)){setError('Isi tanggal dan hasil uji coba.');return}
  setBusy(true)
  try{
   const actor=mode==='shared'?member:identity
   const uploads=await Promise.all(files.map(async file=>{
    if(mode==='demo')return readPhoto(file)
    if(!db||!member)throw new Error('Masuk ke workspace sebelum mengunggah foto.')
    const path=crypto.randomUUID()
    const {error}=await db.storage.from('swizzle').upload(path,file,{contentType:file.type})
    if(error)throw new Error(error.message)
    return path
   }))
   const item={...edit,title,url:address,photos:[...edit.photos,...uploads],author:edit.author||actor,updated:new Date().toISOString(),
    trials:trial?[...edit.trials,{date:testDate,author:actor,ingredients:structuredClone(edit.ingredients),result,next}]:edit.trials}
   const all=items.some(x=>x.id===item.id)?items.map(x=>x.id===item.id?item:x):[...items,item]
   if(mode==='shared'&&db){
    const response=items.some(x=>x.id===item.id)?await db.from('items').update({data:item}).eq('id',item.id).select('id').single():await db.from('items').insert({id:item.id,data:item})
    if(response.error)throw new Error(response.error.message)
   }else localStorage.setItem(cache,JSON.stringify(all))
   setItems(all);setEdit(null);setBubble('Perubahan tersimpan.')
  }catch(e){setError(e instanceof Error?e.message:'Gagal menyimpan. Coba lagi.')}
  finally{setBusy(false)}
 }
 async function login(event:FormEvent){
  event.preventDefault()
  if(!db)return
  setBusy(true);setError('')
  const {error}=await db.auth.signInWithPassword({email,password})
  setBusy(false)
  if(error)setError('Gagal masuk. Periksa email dan kata sandi.')
  else window.location.reload()
 }
 const milestones=items.filter(x=>x.kind==='roadmap').sort((a,b)=>a.deadline.localeCompare(b.deadline))
 const completed=milestones.filter(x=>x.status==='Selesai').length
 const overdue=milestones.filter(late)
 const working=milestones.filter(x=>x.status==='On Progress'&&!late(x))
 const testing=items.filter(x=>x.kind==='resep'&&x.status==='Uji Coba')
 const latest=items.filter(x=>x.kind==='referensi'&&!x.archived).sort((a,b)=>b.created.localeCompare(a.created))
 const src=(value:string)=>mode==='demo'?value:pictures[value]
 const tag=(x:Item)=><span className={'tag '+(late(x)?'red':x.status==='Selesai'||x.status==='Siap Jual'?'green':x.status==='On Progress'||x.status==='Uji Coba'?'amber':'')}>{late(x)?'! Terlambat':x.status==='Selesai'?'✓ Selesai':x.status||x.category}</span>
 const rows=(list:Item[],fallback:string)=><>{list.length?list.map(x=><button className="row" key={x.id} onClick={()=>open(x)}><span><strong>{x.title}</strong><small>{x.deadline?dateLabel(x.deadline)+' · '+x.pic:x.kind==='referensi'?dateLabel(x.created)+' · '+x.author:x.ingredients.length+' bahan'}</small></span>{tag(x)}</button>):<p className="muted">{fallback}</p>}</>
 const add=(kind:string)=>open(blank(kind))
 return <div className="shell"><aside><div className="brand"><span>✳</span> swizzle<span className="hq">HQ</span></div><nav>{Object.entries(pages).map(([k,label],i)=><button key={k} className={page===k?'selected':''} onClick={()=>{setPage(k as Page);setCategory('Semua');setQuery('');setError('');setBubble('')}}><span>{icons[i]}</span>{label}</button>)}</nav><div className="identity">{mode==='demo'?<label>Demo lokal<select value={identity} onChange={e=>setIdentity(e.target.value)}>{people.map(p=><option key={p}>{p}</option>)}</select></label>:<><strong>{member||'Workspace privat'}</strong>{member&&<button onClick={async()=>{await db?.auth.signOut();window.location.reload()}}>Keluar</button>}</>}{db&&<button onClick={()=>switchMode(mode==='demo'?'shared':'demo')}>{mode==='demo'?'Workspace bersama':'Buka demo'}</button>}</div></aside>
 <main><header><div><div className="eyebrow">{mode==='demo'?'● DEMO · DATA TERSIMPAN DI BROWSER INI':'● WORKSPACE PRIVAT'}</div><h1>{page==='dashboard'?'Dasbor Swizzle':pages[page]}</h1><p>{page==='dashboard'?'Pantau resep, keputusan, dan persiapan peluncuran.':{referensi:'Simpan inspirasi desain, gerobak, dan resep.',resep:'Uji takaran dan catat hasil tiap percobaan.',roadmap:'Pantau target dan tenggat peluncuran.',ide:'Simpan ide dan alasan di balik keputusan.'}[page]}</p></div>{page!=='dashboard'&&ready&&(mode==='demo'||member)&&<button className="primary" onClick={()=>add(page)}>＋ {({referensi:'Tambah Referensi',resep:'Tambah Resep',roadmap:'Tambah Milestone',ide:'Tambah Ide'})[page]}</button>}</header>
 {bubble&&<div role="status" className="notice">{bubble}<button onClick={()=>setBubble('')}>×</button></div>}
 {!edit&&error&&<div role="alert" className="error">{error}</div>}
 {!ready?<p>Memuat workspace…</p>:mode==='shared'&&!member?<form className="panel login" onSubmit={login}><h2>Masuk ke workspace</h2><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Kata sandi<input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary" disabled={busy}>Masuk</button></form>:<>
 {page==='dashboard'&&<>
 <section className="hero"><div><div className="eyebrow">PERSIAPAN PELUNCURAN</div><h2>{completed} dari {milestones.length} milestone selesai</h2><progress value={completed} max={milestones.length||1}/><p>{working.length} sedang berjalan · {overdue.length} terlambat</p></div><button onClick={()=>setPage('roadmap')}>Lihat Roadmap ↗</button></section>
 <div className="actions">{[['referensi','Tambah Referensi'],['resep','Tambah Resep'],['roadmap','Tambah Milestone']].map(([kind,label])=><button key={kind} onClick={()=>add(kind)}>＋ {label}</button>)}</div>
 <div className="dashboard-grid">
 <section className="panel"><h2>Deadline terdekat</h2>{rows(milestones.filter(x=>x.status!=='Selesai'&&!late(x)).slice(0,4),'Belum ada deadline mendatang.')}</section>
 <section className="panel"><h2>Resep sedang diuji</h2>{rows(testing,'Belum ada resep yang diuji.')}</section>
 <section className="panel"><h2>Pekerjaan terlambat</h2>{rows(overdue,'Tidak ada pekerjaan terlambat.')}</section>
 <section className="panel"><h2>Referensi terbaru</h2>{rows(latest.slice(0,4),'Belum ada referensi.')}</section>
 </div></>}
 {page==='referensi'&&<><div className="tabs">{['Semua',...categories].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><div className="filters"><input placeholder="Cari judul, tag, atau catatan" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Pengunggah" value={uploader} onChange={e=>setUploader(e.target.value)}><option value="">Semua pengunggah</option>{[...new Set(items.filter(x=>x.kind==='referensi').map(x=>x.author))].map(p=><option key={p}>{p}</option>)}</select><label className="inline"><input type="checkbox" checked={archive} onChange={e=>setArchive(e.target.checked)}/> Arsip</label></div></>}
 {(page==='resep'||page==='referensi'||page==='ide')&&(()=>{
 const visible=items.filter(x=>x.kind===page&&(page!=='referensi'||(x.archived===archive&&(category==='Semua'||category===x.category)&&(!uploader||x.author===uploader)&&[x.title,x.tags,x.note].join(' ').toLowerCase().includes(query.toLowerCase()))))
 if(page==='referensi')visible.sort((a,b)=>b.created.localeCompare(a.created))
 return visible.length?<div className="cards">{visible.map((x,i)=><button className="card" key={x.id} onClick={()=>open(x)}>{page!=='ide'&&<div className="cover" style={{background:colors[i%colors.length]}}>{x.photos[0]&&src(x.photos[0])?<div className="picture" style={{backgroundImage:'url('+src(x.photos[0])+')'}}/>:page==='referensi'?'▧':['🍓','🥭','🍍','🫐','🍫','🍵'][i%6]}</div>}<div className="card-copy">{tag(x)}<h2>{x.title}</h2><p>{page==='resep'?x.ingredients.map(y=>y.name).join(' · '):page==='referensi'?x.author+' · '+dateLabel(x.created):x.note}</p><small>Buka detail ↗</small></div></button>)}</div>:<section className="panel empty">Belum ada {page==='ide'?'ide':page==='resep'?'resep':'referensi'} untuk ditampilkan.</section>
 })()}
 {page==='roadmap'&&<section className="panel"><h2>{completed}/{milestones.length} selesai</h2><p>{working.length} sedang berjalan · {overdue.length} terlambat</p><progress value={completed} max={milestones.length||1}/>{milestones.length?<div className="timeline">{milestones.map(x=><button key={x.id} onClick={()=>open(x)}>{tag(x)}<strong>{x.title}</strong><small>{dateLabel(x.deadline)} · {x.pic}</small></button>)}</div>:<p>Tambahkan milestone pertama untuk mulai menyusun roadmap.</p>}</section>}
 </>}
 </main>
 {edit&&<div className="overlay"><section className="modal" role="dialog" aria-modal="true" aria-label="Detail item"><div className="modal-title"><h2>{edit.title||'Tambah '+pages[edit.kind as Page]}</h2><button disabled={busy} onClick={()=>{setEdit(null);setError('')}} aria-label="Tutup">×</button></div>
 <form onSubmit={persist}>
 {error&&<div role="alert" className="error">{error}</div>}
 <label>{edit.kind==='resep'?'Nama resep':'Judul'}<input required value={edit.title} onChange={e=>patch({title:e.target.value})}/></label>
 {statuses[edit.kind]&&<label>Status<select value={edit.status} onChange={e=>patch({status:e.target.value})}>{statuses[edit.kind].map(s=><option key={s}>{s}</option>)}</select></label>}
 {['referensi','ide'].includes(edit.kind)&&<label>Kategori<select value={edit.category} onChange={e=>patch({category:e.target.value})}>{(edit.kind==='referensi'?categories:['Nama','Varian','Kemasan','Harga','Operasional']).map(c=><option key={c}>{c}</option>)}</select></label>}
 {['roadmap','ide'].includes(edit.kind)&&<label>PIC<select required={edit.kind==='roadmap'} value={edit.pic} onChange={e=>patch({pic:e.target.value})}><option value="">Pilih PIC</option>{people.map(p=><option key={p}>{p}</option>)}</select></label>}
 {edit.kind==='roadmap'&&<label>Deadline<input required type="date" value={edit.deadline} onChange={e=>patch({deadline:e.target.value})}/></label>}
 <label>{['roadmap','ide'].includes(edit.kind)?'Deskripsi':'Catatan'}<textarea value={edit.note} onChange={e=>patch({note:e.target.value})}/></label>
 {edit.kind==='referensi'&&<>
 <label>Link<input type="url" placeholder="https://" value={edit.url} onChange={e=>{patch({url:e.target.value});setDuplicate(false)}}/></label>
 {safeUrl(edit.url)&&<a href={edit.url} target="_blank" rel="noreferrer">Buka link ↗</a>}
 <label>Tag<input placeholder="Kemasan, vendor, resep…" value={edit.tags} onChange={e=>patch({tags:e.target.value})}/></label>
 <label>Foto · Maks. 5 MB per foto<input type="file" multiple accept={imageTypes.join(',')} onChange={e=>{const chosen=Array.from(e.target.files||[]);if(chosen.some(f=>!imageTypes.includes(f.type)||f.size>bytes)){setError('Pilih gambar JPEG, PNG, WebP, GIF, atau AVIF dengan ukuran maksimal 5 MB.');setFiles([]);e.target.value='';return}setError('');setFiles(chosen)}}/></label>
 <div className="photos">{edit.photos.map((p,i)=><div key={p+i}><button type="button" onClick={()=>setPhoto(src(p))} disabled={!src(p)} aria-label={'Perbesar foto '+(i+1)} style={{backgroundImage:src(p)?'url('+src(p)+')':undefined}}/><button type="button" onClick={()=>patch({photos:edit.photos.filter((_,n)=>n!==i)})}>Hapus foto</button></div>)}</div>
 <label className="inline"><input type="checkbox" checked={edit.archived} onChange={e=>patch({archived:e.target.checked})}/> Arsipkan referensi</label>
 {edit.author&&<small>Diunggah oleh {edit.author} · {dateLabel(edit.created)}</small>}
 </>}
 {edit.kind==='ide'&&<label>Catatan keputusan<textarea value={edit.decision} onChange={e=>patch({decision:e.target.value})}/></label>}
 {edit.kind==='resep'&&<>
 <label>Jumlah porsi<input type="number" min="1" required value={edit.servings} onChange={e=>patch({servings:Number(e.target.value)})}/></label>
 <label>Langkah pembuatan<textarea value={edit.steps} onChange={e=>patch({steps:e.target.value})}/></label>
 <h3>Bahan</h3>
 {edit.ingredients.map((ingredient,i)=><div className="ingredient" key={i}>{(['name','amount','unit','note'] as const).map((field,n)=><input key={field} aria-label={['Nama bahan','Takaran','Satuan','Catatan bahan'][n]} placeholder={['Nama bahan','Takaran','Satuan','Catatan'][n]} required={field!=='note'} type={field==='amount'?'number':'text'} min={field==='amount'?0:undefined} step={field==='amount'?'any':undefined} value={ingredient[field]} onChange={e=>patch({ingredients:edit.ingredients.map((row,index)=>index===i?{...row,[field]:field==='amount'?Number(e.target.value):e.target.value}:row)})}/>)}<button type="button" disabled={i===0} aria-label="Geser bahan ke atas" onClick={()=>{const list=[...edit.ingredients];[list[i-1],list[i]]=[list[i],list[i-1]];patch({ingredients:list})}}>↑</button><button type="button" aria-label="Hapus bahan" onClick={()=>patch({ingredients:edit.ingredients.filter((_,n)=>n!==i)})}>×</button></div>)}
 <button type="button" onClick={()=>patch({ingredients:[...edit.ingredients,{name:'',amount:0,unit:'',note:''}]})}>＋ Bahan</button>
 <h3>Riwayat uji coba</h3>
 {edit.trials.map((t,i)=><div className="trial" key={i}><strong>{dateLabel(t.date)} · {t.author}</strong><p>{t.ingredients.map(a=>a.name+' '+a.amount+' '+a.unit).join(' · ')}</p><p>{t.result}</p>{t.next&&<p>Tes berikutnya: {t.next}</p>}</div>)}
 <label className="inline"><input type="checkbox" checked={trial} onChange={e=>setTrial(e.target.checked)}/> Catat uji coba dengan takaran saat ini</label>
 {trial&&<><label>Tanggal<input required type="date" value={testDate} onChange={e=>setTestDate(e.target.value)}/></label><label>Hasil<textarea required value={result} onChange={e=>setResult(e.target.value)}/></label><label>Perubahan berikutnya<textarea value={next} onChange={e=>setNext(e.target.value)}/></label></>}
 </>}
 {['resep','ide'].includes(edit.kind)&&<label>Tautan terkait<select multiple value={edit.links} onChange={e=>patch({links:Array.from(e.target.selectedOptions,o=>o.value)})}>{items.filter(x=>x.kind==='referensi'||(edit.kind==='ide'&&['resep','roadmap'].includes(x.kind))).map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
 {edit.links.map(id=>{const related=items.find(x=>x.id===id);return related?<button key={id} type="button" onClick={()=>open(related)}>{related.title} ↗</button>:null})}
 <button className="primary" disabled={busy}>{busy?'Menyimpan…':'Simpan'}</button>
 </form></section></div>}
 {photo&&<div className="overlay lightbox" onClick={()=>setPhoto('')}><button aria-label="Tutup foto">×</button><div role="img" aria-label="Foto referensi" style={{backgroundImage:'url('+photo+')'}}/></div>}
 </div>
}
