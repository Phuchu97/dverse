import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Logo } from '@/assets/logo'
import { useAuthStore } from '@/stores/auth-store'
import { useRoleLabel } from '@/hooks/use-role-label'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'

export function AppTitle() {
  const { setOpenMobile } = useSidebar()
  const { t } = useTranslation('common')
  const roleName = useAuthStore((s) => s.auth.user?.role)
  const roleLabel = useRoleLabel(roleName)

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          className='gap-2 py-0 hover:bg-transparent active:bg-transparent'
          asChild
        >
          <Link
            to='/'
            onClick={() => setOpenMobile(false)}
            className='flex items-center gap-2'
          >
            <Logo className='size-8 shrink-0' />
            <div className='grid flex-1 text-start text-sm leading-tight'>
              <span className='truncate font-bold'>{t('appName')}</span>
              {roleLabel ? (
                <span className='truncate text-xs text-muted-foreground'>
                  Role: {roleLabel}
                </span>
              ) : null}
            </div>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
