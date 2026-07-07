import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthSplitShell } from '../components/auth-split-shell'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })
  const { t } = useTranslation('auth')

  return (
    <AuthSplitShell>
      <Card className='border-0 bg-transparent shadow-none'>
        <CardHeader className='px-0'>
          <CardTitle className='text-2xl tracking-tight'>
            {t('signIn.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className='px-0'>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
        <CardFooter className='px-0'>
          <p className='text-center text-xs text-muted-foreground'>
            {t('signIn.demoHint')}{' '}
            <span className='font-mono'>admin@dverse.local</span> /{' '}
            <span className='font-mono'>admin123</span>
          </p>
        </CardFooter>
      </Card>
    </AuthSplitShell>
  )
}
