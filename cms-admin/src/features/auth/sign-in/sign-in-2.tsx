import { Link } from '@tanstack/react-router'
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
  return (
    <AuthSplitShell>
      <Card className='border-0 bg-transparent shadow-none'>
        <CardHeader className='px-0'>
          <CardTitle className='text-2xl tracking-tight'>Đăng nhập</CardTitle>
          <CardDescription>
            Enter your email and password below to log into your account.
            Don&apos;t have an account?{' '}
            <Link
              to='/sign-up'
              className='text-nowrap underline underline-offset-4 hover:text-primary'
            >
              Sign Up
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent className='px-0'>
          <UserAuthForm />
        </CardContent>
        <CardFooter className='px-0'>
          <p className='text-center text-xs text-muted-foreground'>
            By clicking sign in, you agree to our{' '}
            <a href='/terms' className='underline underline-offset-4 hover:text-primary'>
              Terms of Service
            </a>{' '}
            and{' '}
            <a href='/privacy' className='underline underline-offset-4 hover:text-primary'>
              Privacy Policy
            </a>
            .
          </p>
        </CardFooter>
      </Card>
    </AuthSplitShell>
  )
}
