import { Logo } from '@/assets/logo'
import { AuthIllustrationPanel } from './auth-illustration-panel'

type AuthSplitShellProps = {
  children: React.ReactNode
}

export function AuthSplitShell({ children }: AuthSplitShellProps) {
  return (
    <div className='relative grid h-svh flex-col lg:max-w-none lg:grid-cols-2'>
      <div className='flex flex-col justify-center px-6 py-10 lg:px-12 xl:px-16'>
        <div className='mx-auto flex w-full max-w-sm flex-col gap-6'>
          <div className='mb-2'>
            <Logo className='h-14 w-14' />
            <p className='mt-2 text-xs text-muted-foreground'>
              Content Management System
            </p>
          </div>
          {children}
        </div>
      </div>
      <AuthIllustrationPanel />
    </div>
  )
}
