import { useState } from 'react'
import { format, parseISO, isValid, startOfDay } from 'date-fns'
import { CalendarIcon, Cross2Icon } from '@radix-ui/react-icons'
import { vi } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

type DatePickerProps = {
  selected?: Date
  onSelect: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  /** Disable dates after today (default true for DOB-style pickers) */
  disableFuture?: boolean
  clearable?: boolean
  align?: 'start' | 'center' | 'end'
}

export function DatePicker({
  selected,
  onSelect,
  placeholder,
  className,
  disableFuture = true,
  clearable = false,
  align = 'start',
}: DatePickerProps) {
  const { t } = useTranslation('components', { keyPrefix: 'datePicker' })
  const [open, setOpen] = useState(false)
  const resolvedPlaceholder = placeholder ?? t('placeholder')

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          data-empty={!selected}
          className={cn(
            'h-10 w-full justify-start gap-2 rounded-md px-3 text-start font-normal',
            'data-[empty=true]:text-muted-foreground',
            'transition-[transform,opacity,background-color,border-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            'active:scale-[0.99]',
            className
          )}
        >
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-md',
              'bg-foreground/4 ring-1 ring-foreground/10'
            )}
          >
            <CalendarIcon className='size-3.5 opacity-70' />
          </span>
          <span className='min-w-0 flex-1 truncate'>
            {selected ? (
              format(selected, 'dd/MM/yyyy', { locale: vi })
            ) : (
              <span>{resolvedPlaceholder}</span>
            )}
          </span>
          {clearable && selected ? (
            <span
              role='button'
              tabIndex={0}
              className='inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground'
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSelect(undefined)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onSelect(undefined)
                }
              }}
              aria-label={t('clear')}
            >
              <Cross2Icon className='size-3.5' />
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0' align={align}>
        <Calendar
          mode='single'
          captionLayout='dropdown'
          selected={selected}
          onSelect={(date) => {
            onSelect(date)
            setOpen(false)
          }}
          disabled={(date: Date) => {
            if (date < new Date('1900-01-01')) return true
            if (disableFuture && date > new Date()) return true
            return false
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

type DateTimePickerProps = {
  selected?: Date
  onSelect: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  /** Disable dates before today (default false) */
  disablePast?: boolean
  /** Disable dates after today (default false for schedule pickers) */
  disableFuture?: boolean
  clearable?: boolean
  align?: 'start' | 'center' | 'end'
}

function mergeDateAndTime(base: Date | undefined, nextDate: Date): Date {
  const merged = new Date(nextDate)
  if (base && isValid(base)) {
    merged.setHours(base.getHours(), base.getMinutes(), 0, 0)
  } else {
    const now = new Date()
    merged.setHours(now.getHours(), now.getMinutes(), 0, 0)
  }
  return merged
}

export function DateTimePicker({
  selected,
  onSelect,
  placeholder,
  className,
  disablePast = false,
  disableFuture = false,
  clearable = false,
  align = 'start',
}: DateTimePickerProps) {
  const { t } = useTranslation('components', { keyPrefix: 'datePicker' })
  const [open, setOpen] = useState(false)
  const resolvedPlaceholder = placeholder ?? t('dateTimePlaceholder')
  const timeValue = selected ? format(selected, 'HH:mm') : ''

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='outline'
          data-empty={!selected}
          className={cn(
            'h-10 w-full justify-start gap-2 rounded-md px-3 text-start font-normal',
            'data-[empty=true]:text-muted-foreground',
            'transition-[transform,opacity,background-color,border-color] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
            'active:scale-[0.99]',
            className
          )}
        >
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-md',
              'bg-foreground/4 ring-1 ring-foreground/10'
            )}
          >
            <CalendarIcon className='size-3.5 opacity-70' />
          </span>
          <span className='min-w-0 flex-1 truncate'>
            {selected ? (
              format(selected, 'dd/MM/yyyy HH:mm', { locale: vi })
            ) : (
              <span>{resolvedPlaceholder}</span>
            )}
          </span>
          {clearable && selected ? (
            <span
              role='button'
              tabIndex={0}
              className='inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground'
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                onSelect(undefined)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onSelect(undefined)
                }
              }}
              aria-label={t('clear')}
            >
              <Cross2Icon className='size-3.5' />
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-auto p-0' align={align}>
        <Calendar
          mode='single'
          captionLayout='dropdown'
          selected={selected}
          onSelect={(date) => {
            if (!date) {
              onSelect(undefined)
              return
            }
            onSelect(mergeDateAndTime(selected, date))
          }}
          disabled={(date: Date) => {
            if (date < new Date('1900-01-01')) return true
            const day = startOfDay(date)
            if (disablePast && day < startOfDay(new Date())) return true
            if (disableFuture && day > startOfDay(new Date())) return true
            return false
          }}
        />
        <div className='border-t border-border px-3 py-3'>
          <div className='grid gap-2'>
            <Label
              htmlFor='datetime-picker-time'
              className='text-sm font-medium'
            >
              {t('time')}
            </Label>
            <Input
              id='datetime-picker-time'
              type='time'
              value={timeValue}
              onChange={(e) => {
                const [hours, minutes] = e.target.value.split(':').map(Number)
                if (
                  Number.isNaN(hours) ||
                  Number.isNaN(minutes) ||
                  e.target.value === ''
                ) {
                  return
                }
                const next = selected ? new Date(selected) : new Date()
                next.setHours(hours, minutes, 0, 0)
                onSelect(next)
              }}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** ISO date string (`yyyy-MM-dd`) helpers for filter query params */
export function parseDateParam(value: string): Date | undefined {
  if (!value) return undefined
  const date = parseISO(value)
  return isValid(date) ? date : undefined
}

export function toDateParam(date: Date | undefined): string {
  if (!date) return ''
  return format(date, 'yyyy-MM-dd')
}

/** Local `yyyy-MM-ddTHH:mm` helpers (datetime-local compatible) */
export function parseLocalDatetime(value: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return isValid(date) ? date : undefined
}

export function toLocalDatetime(date: Date | undefined): string {
  if (!date || !isValid(date)) return ''
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

export function toIsoDatetime(date: Date | undefined): string {
  if (!date || !isValid(date)) return ''
  return date.toISOString()
}
