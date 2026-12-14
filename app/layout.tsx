import type { Metadata, Viewport } from 'next'
import { Inter, Instrument_Sans, IBM_Plex_Mono } from 'next/font/google'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'

const text = Inter({ subsets: ['latin'], variable: '--font-text' })
const display = Instrument_Sans({ subsets: ['latin'], variable: '--font-display' })
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono' })

const title = 'Almunakh demo: a sample climate risk dashboard'
const description =
  'A sample of the Almunakh executive dashboard for a fictional airline. Move through the days before a hurricane, open the early warnings, and apply the recommended actions to see the estimated exposure change.'

export const metadata: Metadata = {
  metadataBase: new URL('https://demo.almunakh.com'),
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: 'https://demo.almunakh.com', siteName: 'Almunakh', locale: 'en_US', type: 'website',
    images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'The Almunakh sample dashboard: a globe with a hurricane approaching an airline hub, beside the estimated exposure.' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpg'] },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#04070d' }

const jsonLd = {
  '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Almunakh demo', url: 'https://demo.almunakh.com', description,
  applicationCategory: 'BusinessApplication', operatingSystem: 'Web', isAccessibleForFree: true,
  publisher: { '@type': 'Organization', '@id': 'https://almunakh.com/#organization', name: 'Almunakh', url: 'https://almunakh.com/' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable} ${mono.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
        <SpeedInsights />
      </body>
    </html>
  )
}
