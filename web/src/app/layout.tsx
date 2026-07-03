import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Providers } from '@/components/providers'
import { OnboardingSlides } from '@/components/social/comments'
import { SiteFooter, SiteHeader, MobileBottomNav } from '@/components/layout/site-chrome'
import { PageBackground } from '@/components/layout/page-background'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: {
    default: 'DVERSE — Đọc truyện tranh & webtoon',
    template: '%s | DVERSE',
  },
  description: 'Nền tảng đọc truyện tranh, webtoon và tiểu thuyết DVERSE',
  icons: {
    icon: '/images/logo-dverse.jpeg',
    apple: '/images/logo-dverse.jpeg',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="relative flex min-h-dvh flex-col bg-background text-foreground">
        <Providers>
          <PageBackground />
          <div className="relative z-10 flex min-h-dvh flex-col">
            <OnboardingSlides />
            <SiteHeader />
            <main className="flex flex-1 flex-col pb-16 sm:pb-0">{children}</main>
            <SiteFooter />
            <MobileBottomNav />
          </div>
        </Providers>
      </body>
    </html>
  )
}
