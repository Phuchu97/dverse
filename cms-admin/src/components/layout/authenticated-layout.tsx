import { Outlet } from '@tanstack/react-router'
import { getCookie } from '@/lib/cookies'
import { PageTransition } from '@/lib/gsap/PageTransition'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { PageBackground } from '@/components/cms/page-background'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/skip-to-main'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider defaultOpen={defaultOpen}>
          <SkipToMain />
          <AppSidebar />
          <SidebarInset
            className={cn(
              'relative isolate min-h-svh !bg-transparent',
              // Set content container, so we can use container queries
              '@container/content',

              // If layout is fixed, set the height
              // to 100svh to prevent overflow
              'has-data-[layout=fixed]:h-svh',

              // If layout is fixed and sidebar is inset,
              // set the height to 100svh - spacing (total margins) to prevent overflow
              'peer-data-[variant=inset]:has-data-[layout=fixed]:h-[calc(100svh-(var(--spacing)*4))]'
            )}
          >
            <PageBackground />
            {children ?? (
              <PageTransition className='relative z-10 [&_[data-slot=card]]:border-border/60 [&_[data-slot=card]]:bg-card dark:[&_[data-slot=card]]:border-border/50 dark:[&_[data-slot=card]]:bg-card/78 dark:[&_[data-slot=card]]:backdrop-blur-md'>
                <Outlet />
              </PageTransition>
            )}
          </SidebarInset>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
