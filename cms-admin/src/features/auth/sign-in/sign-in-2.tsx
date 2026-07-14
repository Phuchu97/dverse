import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthSplitShell } from '../components/auth-split-shell'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn2() {
  const { t } = useTranslation('auth', { keyPrefix: 'signIn' })

  return (
    <AuthSplitShell>
      <Card className='border-0 bg-transparent shadow-none'>
        <CardHeader className='px-0'>
          <CardTitle className='text-2xl tracking-tight'>
            {t('title')}
          </CardTitle>
          <CardDescription>
            {t('signIn2Desc')} {t('noAccount')}{' '}
            <Link
              to='/sign-up'
              className='text-nowrap underline underline-offset-4 hover:text-primary'
            >
              {t('signUpLink')}
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent className='px-0'>
          <UserAuthForm />
        </CardContent>
        <CardFooter className='px-0'>
          <p className='text-center text-xs text-muted-foreground'>
            {t('termsPrefix')}{' '}
            <a
              href='/terms'
              className='underline underline-offset-4 hover:text-primary'
            >
              {t('termsOfService')}
            </a>{' '}
            {t('and')}{' '}
            <a
              href='/privacy'
              className='underline underline-offset-4 hover:text-primary'
            >
              {t('privacyPolicy')}
            </a>
            .
          </p>
        </CardFooter>
      </Card>
    </AuthSplitShell>
  )
}
