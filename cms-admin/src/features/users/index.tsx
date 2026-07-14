import { useQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { appUsersApi } from '@/lib/api'
import { Skeleton } from '@/components/ui/skeleton'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { UsersDialogs } from './components/users-dialogs'
import { UsersPrimaryButtons } from './components/users-primary-buttons'
import { UsersProvider } from './components/users-provider'
import { UsersTable } from './components/users-table'

const route = getRouteApi('/_authenticated/users/')

export function Users() {
  const { t } = useTranslation('users')
  const search = route.useSearch()
  const navigate = route.useNavigate()

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['legacy-users'],
    queryFn: async () => {
      const response = await appUsersApi.list({ perPage: 50 })
      return response.data.items.map((user) => ({
        id: user.id,
        firstName: user.nickname || '',
        lastName: '',
        username: user.nickname || user.email || user.id,
        email: user.email || '',
        phoneNumber: user.phone || '',
        status: user.status as 'active' | 'inactive' | 'invited' | 'suspended',
        role: 'admin' as const,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.createdAt),
      }))
    },
  })

  return (
    <UsersProvider>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>

      <Main className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'>
        <CmsPageHeader
          title={t('title')}
          description={t('description')}
          actions={<UsersPrimaryButtons />}
        />
        {isLoading ? (
          <Skeleton className='h-[400px] w-full' />
        ) : (
          <UsersTable data={users} search={search} navigate={navigate} />
        )}
      </Main>

      <UsersDialogs />
    </UsersProvider>
  )
}
