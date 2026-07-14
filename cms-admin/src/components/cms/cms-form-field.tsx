import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'

/** 8px gap between label and control */
export const CMS_FORM_FIELD_CLASS = 'grid gap-2'

/** Uniform single-line form control height (40px) and font size */
export const CMS_FORM_CONTROL_CLASS = 'h-10 text-sm'

type CmsFormFieldProps = {
  label?: ReactNode
  htmlFor?: string
  children: ReactNode
  hint?: ReactNode
  className?: string
}

export function CmsFormField({
  label,
  htmlFor,
  children,
  hint,
  className,
}: CmsFormFieldProps) {
  return (
    <div className={cn(CMS_FORM_FIELD_CLASS, className)}>
      {label ? (
        <Label htmlFor={htmlFor} className='text-sm font-medium'>
          {label}
        </Label>
      ) : null}
      {children}
      {hint ? <p className='text-xs text-muted-foreground'>{hint}</p> : null}
    </div>
  )
}
