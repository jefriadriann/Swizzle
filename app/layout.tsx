import './style.css'
import type { ReactNode } from 'react'
export const metadata = {title:'Swizzle HQ', description:'Ruang kerja peluncuran Swizzle'}
export default function Layout({children}:{children:ReactNode}) {
 return <html lang="id"><body>{children}</body></html>
}
