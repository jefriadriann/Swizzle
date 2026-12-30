export type Ingredient = {
  name: string
  amount: number
  unit: string
  note: string
}
export type Trial = {
  scores?: Record<string, number>
  date: string
  author: string
  ingredients: Ingredient[]
  result: string
  next: string
}
export type Item = {
  deletedAt?: string
  history?: { actor: string; action: string; at: string }[]
  comments?: { actor: string; text: string; at: string }[]
  checks?: { text: string; done: boolean }[]
  pinned?: boolean
  ingredientCost?: number
  packagingCost?: number
  price?: number
  book?: import('./studio').Book
  amount?: number
  quantity?: number
  fee?: number
  location?: string
  payment?: string
  id: string
  kind: string
  title: string
  category: string
  note: string
  url: string
  tags: string
  photos: string[]
  author: string
  created: string
  updated: string
  status: string
  pic: string
  deadline: string
  startDate?: string
  outcome?: string
  servings: number
  steps: string
  ingredients: Ingredient[]
  trials: Trial[]
  links: string[]
  decision: string
  archived: boolean
}
export const categories = [
  'Recipe video',
  'Cart',
  'Design',
  'Layout',
  'Packaging',
  'Social',
]
export const statuses: Record<string, string[]> = {
  brand: ['Proposed', 'Approved', 'Previous concept'],
  resep: ['Draft', 'Testing', 'Ready to sell'],
  roadmap: ['Not started', 'In progress', 'Review', 'Complete'],
  ide: ['Draft', 'In review', 'Final', 'Archived'],
}
export const blank = (kind: string): Item => ({
  id: crypto.randomUUID(),
  kind,
  title: '',
  category: kind === 'referensi' ? categories[0] : 'Menu',
  note: '',
  url: '',
  tags: '',
  photos: [],
  author: '',
  created: new Date().toISOString(),
  updated: '',
  status: statuses[kind]?.[0] ?? '',
  pic: '',
  deadline: '',
  servings: 1,
  steps: '',
  ingredients: [],
  trials: [],
  links: [],
  decision: '',
  archived: false,
})
export const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format(
    new Date(),
  )
export const dateLabel = (date: string) =>
  date
    ? new Intl.DateTimeFormat('en-GB', {
        dateStyle: 'medium',
        timeZone: 'Asia/Jakarta',
      }).format(new Date(date))
    : '—'
export const late = (item: Item) =>
  item.status !== 'Complete' && !!item.deadline && item.deadline < today()

const previousStatuses: Record<string, string> = {
  'Belum Mulai': 'Not started',
  'On Progress': 'In progress',
  Selesai: 'Complete',
  Ide: 'Draft',
  'Uji Coba': 'Testing',
  'Siap Jual': 'Ready to sell',
  Dibahas: 'In review',
  Dipilih: 'Final',
  Disimpan: 'Archived',
}
const previousCategories: Record<string, string> = {
  'Video Resep': 'Recipe video',
  Gerobak: 'Cart',
  Desain: 'Design',
  'Preview Layout': 'Layout',
  Nama: 'Menu',
  Varian: 'Menu',
  Kemasan: 'Design',
  Harga: 'Menu',
  Operasional: 'Cart',
}
export function normalize(item: Item): Item {
  return {
    ...item,
    status: previousStatuses[item.status] ?? item.status,
    category: previousCategories[item.category] ?? item.category,
  }
}
