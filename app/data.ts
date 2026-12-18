export type Ingredient = {name:string; amount:number; unit:string; note:string}
export type Trial = {date:string; author:string; ingredients:Ingredient[]; result:string; next:string}
export type Item = {id:string; kind:string; title:string; category:string; note:string; url:string; tags:string; photos:string[]; author:string; created:string; updated:string; status:string; pic:string; deadline:string; servings:number; steps:string; ingredients:Ingredient[]; trials:Trial[]; links:string[]; decision:string; archived:boolean}
export const categories = ['Video Resep','Gerobak','Desain','Preview Layout']
export const statuses:Record<string,string[]> = {resep:['Ide','Uji Coba','Siap Jual'],roadmap:['Belum Mulai','On Progress','Selesai'],ide:['Ide','Dibahas','Dipilih','Disimpan']}
export const blank = (kind:string):Item => ({id:crypto.randomUUID(),kind,title:'',category:kind==='referensi'?categories[0]:'Nama',note:'',url:'',tags:'',photos:[],author:'',created:new Date().toISOString(),updated:'',status:statuses[kind]?.[0]??'',pic:'',deadline:'',servings:1,steps:'',ingredients:[],trials:[],links:[],decision:'',archived:false})
export const today = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date())
export const dateLabel = (date:string) => date ? new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeZone:'Asia/Jakarta'}).format(new Date(date)) : '—'
export const late = (item:Item) => item.status!=='Selesai' && !!item.deadline && item.deadline<today()
export function seed():Item[] {
 const recipes = [
 ['Strawban','Stroberi|100|g,Pisang|80|g,Susu|150|ml,Es|70|g'],
 ['Manglow','Mangga|120|g,Yogurt|100|g,Air|70|ml,Es|70|g'],
 ['Coco Crush','Nanas|100|g,Air kelapa|150|ml,Perasan jeruk nipis|10|ml,Es|70|g'],
 ['Berry Rally','Blueberry|70|g,Stroberi|70|g,Yogurt|100|g,Air|60|ml,Es|60|g'],
 ['Choco Dash','Pisang|90|g,Susu|160|ml,Bubuk kakao|8|g,Madu|10|ml,Es|60|g'],
 ['Matcha Sprint','Bubuk matcha|3|g,Susu|170|ml,Air|30|ml,Sirup vanila|10|ml,Es|70|g']]
 return [...recipes.map(([title,raw],i)=>({...blank('resep'),id:'resep-'+i,title,status:i===0?'Uji Coba':'Ide',ingredients:raw.split(',').map(row=>{const [name,amount,unit]=row.split('|');return {name,amount:Number(amount),unit,note:''}})})),
 ...['Finalisasi resep','Pilih desain gerobak','Uji layout dan alur kerja','Soft launch'].map((title,i)=>({...blank('roadmap'),id:'roadmap-'+i,title,pic:i%2?'Dhika':'Jefri',deadline:new Date(Date.parse(today())+[7,14,21,30][i]*86400000).toISOString().slice(0,10),status:['Selesai','On Progress','Belum Mulai','Belum Mulai'][i]}))]
}
