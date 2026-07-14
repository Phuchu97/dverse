import { useMemo } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import { showSubmittedData } from '@/lib/show-submitted-data'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

const itemIds = [
  'recents',
  'home',
  'applications',
  'desktop',
  'downloads',
  'documents',
] as const

type DisplayFormValues = {
  items: string[]
}

const defaultValues: Partial<DisplayFormValues> = {
  items: ['recents', 'home'],
}

export function DisplayForm() {
  const { t } = useTranslation('settings', { keyPrefix: 'display' })

  const displayFormSchema = useMemo(
    () =>
      z.object({
        items: z
          .array(z.string())
          .refine((value) => value.some((item) => item), {
            message: t('validation.minOne'),
          }),
      }),
    [t]
  )

  const form = useForm<DisplayFormValues>({
    resolver: zodResolver(displayFormSchema),
    defaultValues,
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => showSubmittedData(data))}
        className='space-y-8'
      >
        <FormField
          control={form.control}
          name='items'
          render={() => (
            <FormItem>
              <div className='mb-4'>
                <FormLabel>{t('sidebar')}</FormLabel>
                <FormDescription>{t('sidebarDesc')}</FormDescription>
              </div>
              {itemIds.map((itemId) => (
                <FormField
                  key={itemId}
                  control={form.control}
                  name='items'
                  render={({ field }) => {
                    return (
                      <FormItem
                        key={itemId}
                        className='flex flex-row items-start'
                      >
                        <FormControl>
                          <Checkbox
                            checked={field.value?.includes(itemId)}
                            onCheckedChange={(checked) => {
                              return checked
                                ? field.onChange([...field.value, itemId])
                                : field.onChange(
                                    field.value?.filter(
                                      (value) => value !== itemId
                                    )
                                  )
                            }}
                          />
                        </FormControl>
                        <FormLabel className='font-normal'>
                          {t(`items.${itemId}`)}
                        </FormLabel>
                      </FormItem>
                    )
                  }}
                />
              ))}
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type='submit'>{t('updateDisplay')}</Button>
      </form>
    </Form>
  )
}
