import type { Metadata } from 'next'
import { DEFAULT_OG_IMAGE } from '@/lib/seo'

// page.tsx is a client component and cannot export metadata. The tool's
// headings, prompt suggestions and demo gallery are still server-rendered, so
// the page is indexable; it just needs its own canonical/title.
export const metadata: Metadata = {
  title: 'AI Wallpaper Generator - Free Custom Desktop Wallpapers',
  description:
    'Describe the wallpaper you want and AI makes a custom 16:9 desktop wallpaper (1344 x 768) in seconds. Free to use with a Wallpaperz account.',
  alternates: { canonical: '/ai-generate' },
  openGraph: {
    url: 'https://www.wallpaperz.in/ai-generate',
    title: 'AI Wallpaper Generator | Wallpaperz',
    images: [DEFAULT_OG_IMAGE],
  },
}

export default function AiGenerateLayout({ children }: { children: React.ReactNode }) {
  return children
}
