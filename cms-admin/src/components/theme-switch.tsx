import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { Button } from '@/components/ui/button'

export function ThemeSwitch() {
  const { t } = useTranslation('common')
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  useEffect(() => {
    const themeColor = isDark ? '#020817' : '#eef2f5'
    const metaThemeColor = document.querySelector("meta[name='theme-color']")
    if (metaThemeColor) metaThemeColor.setAttribute('content', themeColor)
  }, [isDark])

  return (
    <Button
      type='button'
      variant='ghost'
      size='icon'
      className='scale-95 rounded-full'
      aria-label={t('toggleTheme')}
      title={isDark ? t('light') : t('dark')}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <Sun
        className={cn(
          'size-[1.2rem] transition-all',
          isDark ? 'scale-100 rotate-0' : 'scale-0 -rotate-90'
        )}
      />
      <Moon
        className={cn(
          'absolute size-[1.2rem] transition-all',
          isDark ? 'scale-0 rotate-90' : 'scale-100 rotate-0'
        )}
      />
      <span className='sr-only'>{t('toggleTheme')}</span>
    </Button>
  )
}
