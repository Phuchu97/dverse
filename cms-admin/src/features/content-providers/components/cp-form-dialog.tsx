import { useEffect, useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  contentProvidersApi,
  type BankAccountInfo,
  type ContentProvider,
} from '@/lib/api/content-providers'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { BezelCard } from '@/components/cms/bezel-card'
import { SeriesImageUploadField } from '@/features/series/components/series-image-upload-field'
import { CpDocumentUploadField } from './cp-document-upload-field'

type CPFormValues = {
  name: string
  contactEmail: string
  contactPhone: string
  logoUrl: string
  revenueSharePercent: string
  status: 'active' | 'inactive' | 'suspended'
  bankName: string
  bankBranch: string
  accountNumber: string
  accountHolder: string
  contractFileUrl: string
  contractFileName: string
}

function RequiredMark() {
  return (
    <span className='ms-0.5 text-destructive' aria-hidden='true'>
      *
    </span>
  )
}

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  cp?: ContentProvider | null
  onSaved: () => void
}

function toFormValues(cp?: ContentProvider | null): CPFormValues {
  const bank = cp?.bankAccountInfo
  return {
    name: cp?.name ?? '',
    contactEmail: cp?.contactEmail ?? '',
    contactPhone: cp?.contactPhone ?? '',
    logoUrl: cp?.logoUrl ?? '',
    revenueSharePercent: cp?.revenueSharePercent?.toString() ?? '',
    status: (cp?.status as CPFormValues['status']) ?? 'active',
    bankName: bank?.bankName ?? '',
    bankBranch: bank?.branch ?? '',
    accountNumber: bank?.accountNumber ?? '',
    accountHolder: bank?.accountHolder ?? '',
    contractFileUrl: cp?.contractFileUrl ?? '',
    contractFileName: '',
  }
}

function buildBankInfo(values: CPFormValues): BankAccountInfo | undefined {
  const bankName = values.bankName.trim()
  const accountNumber = values.accountNumber.trim()
  const accountHolder = values.accountHolder.trim()
  const branch = values.bankBranch.trim()

  if (!bankName && !accountNumber && !accountHolder && !branch) {
    return undefined
  }

  return {
    bankName,
    branch: branch || undefined,
    accountNumber,
    accountHolder,
  }
}

export function CPFormDialog({ open, onOpenChange, cp, onSaved }: Props) {
  const { t } = useTranslation('contentProviders', { keyPrefix: 'dialog' })
  const { t: tw } = useTranslation('workflow', { keyPrefix: 'status' })
  const { t: tc } = useTranslation('common')

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().min(1, t('validation.nameRequired')),
        contactEmail: z.union([
          z.string().email(t('validation.emailInvalid')),
          z.literal(''),
        ]),
        contactPhone: z.string(),
        logoUrl: z.string(),
        revenueSharePercent: z.string(),
        status: z.enum(['active', 'inactive', 'suspended']),
        bankName: z.string(),
        bankBranch: z.string(),
        accountNumber: z.string(),
        accountHolder: z.string(),
        contractFileUrl: z.string(),
        contractFileName: z.string(),
      }),
    [t]
  )

  type FormValues = z.infer<typeof schema>

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(cp),
  })

  useEffect(() => {
    if (open) {
      form.reset(toFormValues(cp))
    }
  }, [open, cp, form])

  const saveMutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        name: values.name.trim(),
        contactEmail: values.contactEmail.trim() || undefined,
        contactPhone: values.contactPhone?.trim() || undefined,
        logoUrl: values.logoUrl || undefined,
        revenueSharePercent: values.revenueSharePercent
          ? parseFloat(values.revenueSharePercent)
          : undefined,
        status: cp ? values.status : 'active',
        bankAccountInfo: buildBankInfo(values),
        contractFileUrl: values.contractFileUrl || undefined,
      }
      if (cp) return contentProvidersApi.update(cp.id, payload)
      return contentProvidersApi.create(payload)
    },
    onSuccess: () => {
      toast.success(cp ? t('updated') : t('created'))
      onSaved()
      onOpenChange(false)
    },
    onError: () => toast.error(tc('saveFailed')),
  })

  const isEdit = Boolean(cp)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl md:max-w-2xl'>
        <SheetHeader className='shrink-0 border-b px-6 py-5 text-start'>
          <span className='mb-2 inline-flex w-fit rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-muted-foreground uppercase'>
            {t('eyebrow')}
          </span>
          <SheetTitle className='text-2xl font-semibold tracking-tight'>
            {isEdit ? t('editTitle') : t('createTitle')}
          </SheetTitle>
          <SheetDescription className='max-w-md leading-relaxed'>
            {t('description')}
          </SheetDescription>
        </SheetHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-6'>
          <Form {...form}>
            <form
              id='cp-form'
              className='grid gap-8 py-6 pb-8'
              onSubmit={form.handleSubmit((values) =>
                saveMutation.mutate(values)
              )}
            >
              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>{t('sections.profile')}</h3>
                <FormField
                  control={form.control}
                  name='name'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {tc('name')}
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='logoUrl'
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <SeriesImageUploadField
                          label={t('logo')}
                          description={t('logoHint')}
                          value={field.value}
                          onChange={field.onChange}
                          aspect='square'
                          embedded
                          compact
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='contactEmail'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('contactEmail')}</FormLabel>
                        <FormControl>
                          <Input type='email' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='contactPhone'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('contactPhone')}</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className={cn('grid gap-4', isEdit && 'sm:grid-cols-2')}>
                  <FormField
                    control={form.control}
                    name='revenueSharePercent'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('revenueShare')}</FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min={0}
                            max={100}
                            step='0.1'
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {isEdit && (
                    <FormField
                      control={form.control}
                      name='status'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{tc('status')}</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value='active'>
                                {tw('active')}
                              </SelectItem>
                              <SelectItem value='inactive'>
                                {tw('inactive')}
                              </SelectItem>
                              <SelectItem value='suspended'>
                                {tw('suspended')}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </section>

              <section className='grid gap-4'>
                <div>
                  <h3 className='text-sm font-medium'>{t('sections.bank')}</h3>
                  <p className='mt-1 text-xs text-muted-foreground'>
                    {t('bankHint')}
                  </p>
                </div>
                <BezelCard padding='sm' innerClassName='grid gap-4'>
                  <FormField
                    control={form.control}
                    name='bankName'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('bankName')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('bankNamePlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='bankBranch'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t('bankBranch')}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t('bankBranchPlaceholder')}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className='grid gap-4 sm:grid-cols-2'>
                    <FormField
                      control={form.control}
                      name='accountNumber'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('accountNumber')}</FormLabel>
                          <FormControl>
                            <Input
                              inputMode='numeric'
                              className='font-mono tabular-nums'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name='accountHolder'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{t('accountHolder')}</FormLabel>
                          <FormControl>
                            <Input
                              placeholder={t('accountHolderPlaceholder')}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </BezelCard>
              </section>

              <section className='grid gap-4'>
                <div>
                  <h3 className='text-sm font-medium'>
                    {t('sections.contract')}
                  </h3>
                  <p className='mt-1 text-xs text-muted-foreground'>
                    {t('contractHint')}
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name='contractFileUrl'
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <CpDocumentUploadField
                          label={t('contractFile')}
                          description={t('contractFileHint')}
                          value={field.value}
                          fileName={form.watch('contractFileName')}
                          onChange={(url, fileName) => {
                            field.onChange(url)
                            if (fileName)
                              form.setValue('contractFileName', fileName)
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>
            </form>
          </Form>
        </div>

        <SheetFooter className='shrink-0 flex-row justify-end gap-2 border-t px-6 py-4'>
          <Button
            type='button'
            variant='outline'
            onClick={() => onOpenChange(false)}
          >
            {tc('cancel')}
          </Button>
          <Button
            type='submit'
            form='cp-form'
            className='px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? tc('saving') : tc('save')}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
