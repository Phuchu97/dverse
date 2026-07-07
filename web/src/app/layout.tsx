import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Providers } from '@/components/providers'
import { OnboardingWelcome } from '@/components/onboarding/onboarding-welcome'
import { SiteFooter, SiteHeader, SiteMain, MobileBottomNav } from '@/components/layout/site-chrome'
import { PageBackground } from '@/components/layout/page-background'
import { Toaster } from '@/components/ui/toast'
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
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  title: {
    default: 'DVERSE — Đọc truyện tranh & webtoon',
    template: '%s | DVERSE',
  },
  description: 'Nền tảng đọc truyện tranh, webtoon và tiểu thuyết DVERSE',
  openGraph: {
    title: 'DVERSE — Đọc truyện tranh & webtoon',
    description: 'Nền tảng đọc truyện tranh, webtoon và tiểu thuyết DVERSE',
    images: ['/images/logo-dverse.jpeg'],
  },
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
            <OnboardingWelcome />
            <SiteHeader />
            <SiteMain>{children}</SiteMain>
            <SiteFooter />
            <MobileBottomNav />
          </div>
          <Toaster />
        </Providers>
      </body>
    </html>
  )
}
