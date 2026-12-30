import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './style.css'
import './hq.css'
import type { ReactNode } from 'react'
export const metadata = {
  title: 'Swizzle HQ',
  description: 'Swizzle beverage studio workspace',
}
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
