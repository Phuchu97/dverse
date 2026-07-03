import { useSearch } from '@tanstack/react-router'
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

  return (
    <AuthSplitShell>
      <Card className='border-0 bg-transparent shadow-none'>
        <CardHeader className='px-0'>
          <CardTitle className='text-2xl tracking-tight'>Đăng nhập</CardTitle>
        </CardHeader>
        <CardContent className='px-0'>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
        <CardFooter className='px-0'>
          <p className='text-center text-xs text-muted-foreground'>
            Demo: <span className='font-mono'>admin@dverse.local</span> /{' '}
            <span className='font-mono'>admin123</span>
          </p>
        </CardFooter>
      </Card>
    </AuthSplitShell>
  )
}
