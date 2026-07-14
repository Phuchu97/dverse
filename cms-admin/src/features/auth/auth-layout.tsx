import { Logo } from '@/assets/logo'

type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='container grid h-svh max-w-none items-center justify-center'>
      <div className='mx-auto flex w-full flex-col justify-center space-y-2 py-8 sm:p-8'>
        <div className='mb-6 flex flex-col items-center gap-2'>
          <Logo className='h-14 w-14' />
          <p className='text-xs text-muted-foreground'>
            Content Management System
          </p>
        </div>
        {children}
      </div>
    </div>
  )
}
