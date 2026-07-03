import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { BezelCard } from '@/components/cms/bezel-card'
import { ContentProviderCombobox } from '@/components/cms/content-provider-combobox'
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
import { Textarea } from '@/components/ui/textarea'
import { seriesApi } from '@/lib/api'
import { taxonomyApi } from '@/lib/api/taxonomy'
import { CONTENT_FORMATS } from '@/lib/content-format'
import { SERIES_TYPES } from '@/lib/series-type'
import { cn } from '@/lib/utils'
import { SeriesImageUploadField } from './series-image-upload-field'

const createSeriesSchema = z.object({
  contentProviderId: z.string().min(1, 'Select a content provider'),
  titleVn: z.string().min(1, 'Vietnamese title is required'),
  titleEn: z.string().optional(),
  author: z.string().min(1, 'Author is required'),
  artist: z.string().optional(),
  publisher: z.string().optional(),
  synopsisVn: z
    .string()
    .min(20, 'Synopsis must be at least 20 characters'),
  format: z.enum(['manga', 'light_novel']),
  type: z.enum(['series', 'oneshot']),
  status: z.enum(['ongoing', 'completed', 'hiatus', 'upcoming']),
  ageRating: z.string().min(1, 'Age rating is required'),
  thumbnailUrl: z.string().min(1, 'Thumbnail image is required'),
  bannerUrl: z.string().min(1, 'Banner image is required'),
  genreIds: z.array(z.string()).min(1, 'Select at least one genre'),
  seoSlug: z.string().optional(),
})

type CreateSeriesForm = z.infer<typeof createSeriesSchema>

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
  onCreated: () => void
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function SeriesCreateDialog({ open, onOpenChange, onCreated }: Props) {
  const navigate = useNavigate()
  const form = useForm<CreateSeriesForm>({
    resolver: zodResolver(createSeriesSchema),
    defaultValues: {
      contentProviderId: '',
      titleVn: '',
      titleEn: '',
      author: '',
      artist: '',
      publisher: '',
      synopsisVn: '',
      format: 'manga',
      type: 'series',
      status: 'ongoing',
      ageRating: '',
      thumbnailUrl: '',
      bannerUrl: '',
      genreIds: [],
      seoSlug: '',
    },
  })

  const { data: genres = [] } = useQuery({
    queryKey: ['genres'],
    queryFn: async () => (await taxonomyApi.listGenres()).data,
    enabled: open,
  })

  useEffect(() => {
    if (!open) {
      form.reset()
    }
  }, [open, form])

  const createMutation = useMutation({
    mutationFn: (values: CreateSeriesForm) => {
      const slug =
        values.seoSlug?.trim() ||
        `${slugify(values.titleVn)}-${Date.now().toString(36)}`
      return seriesApi.create({
        contentProviderId: values.contentProviderId,
        titleVn: values.titleVn.trim(),
        titleEn: values.titleEn?.trim() || undefined,
        author: values.author.trim(),
        artist: values.artist?.trim() || undefined,
        publisher: values.publisher?.trim() || undefined,
        synopsisVn: values.synopsisVn.trim(),
        format: values.format,
        type: values.type,
        status: values.status,
        ageRating: values.ageRating,
        thumbnailUrl: values.thumbnailUrl,
        bannerUrl: values.bannerUrl,
        genreIds: values.genreIds,
        slug,
        seoSlug: values.seoSlug?.trim() || slug,
      })
    },
    onSuccess: (res) => {
      const seriesId = res.data.id
      toast.success('Series created')
      onCreated()
      onOpenChange(false)
      form.reset()
      navigate({
        to: '/series/$seriesId/chapters/new',
        params: { seriesId },
      })
    },
    onError: () => toast.error('Could not create series'),
  })

  const titleVn = form.watch('titleVn')
  const seoSlug = form.watch('seoSlug')

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className='flex h-full max-h-[100dvh] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl md:max-w-2xl'>
        <SheetHeader className='shrink-0 border-b px-6 py-5 text-start'>
          <span className='mb-2 inline-flex w-fit rounded-full bg-foreground/[0.04] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground'>
            New catalog entry
          </span>
          <SheetTitle className='text-2xl font-semibold tracking-tight'>
            Create series
          </SheetTitle>
          <SheetDescription className='max-w-md leading-relaxed'>
            Fill in the required metadata and cover assets. You can refine license,
            related titles, and ratings later from the edit screen.
          </SheetDescription>
        </SheetHeader>

        <div className='min-h-0 flex-1 overflow-y-auto overscroll-contain px-6'>
          <Form {...form}>
            <form
              id='series-create-form'
              className='grid gap-8 py-6 pb-8'
              onSubmit={form.handleSubmit((values) => createMutation.mutate(values))}
            >
              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>Ownership</h3>
                <FormField
                  control={form.control}
                  name='contentProviderId'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Content provider
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <ContentProviderCombobox
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>Titles and credits</h3>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='titleVn'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Title (VN)
                          <RequiredMark />
                        </FormLabel>
                        <FormControl>
                          <Input placeholder='Midnight Signal' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='titleEn'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title (EN)</FormLabel>
                        <FormControl>
                          <Input placeholder='Optional English title' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='author'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Author
                          <RequiredMark />
                        </FormLabel>
                        <FormControl>
                          <Input placeholder='Writer name' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='artist'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Artist</FormLabel>
                        <FormControl>
                          <Input placeholder='Illustrator name' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name='publisher'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Publisher</FormLabel>
                      <FormControl>
                        <Input placeholder='Publishing label' {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>Cover assets</h3>
                <div className='grid gap-6'>
                  <FormField
                    control={form.control}
                    name='thumbnailUrl'
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <SeriesImageUploadField
                            label='Thumbnail'
                            description='Portrait cover, min 400×600px recommended'
                            value={field.value}
                            onChange={field.onChange}
                            aspect='portrait'
                            required
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='bannerUrl'
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <SeriesImageUploadField
                            label='Banner'
                            description='Wide hero image for series page'
                            value={field.value}
                            onChange={field.onChange}
                            aspect='banner'
                            required
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>Synopsis and classification</h3>
                <FormField
                  control={form.control}
                  name='type'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Title type
                        <RequiredMark />
                      </FormLabel>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        {SERIES_TYPES.map((item) => (
                          <button
                            key={item.value}
                            type='button'
                            onClick={() => field.onChange(item.value)}
                            className={cn(
                              'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                              field.value === item.value
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-muted/40'
                            )}
                          >
                            <p className='text-sm font-medium'>{item.label}</p>
                            <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                              {item.description}
                            </p>
                          </button>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='format'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Content format
                        <RequiredMark />
                      </FormLabel>
                      <div className='grid gap-3 sm:grid-cols-2'>
                        {CONTENT_FORMATS.map((fmt) => (
                          <button
                            key={fmt.value}
                            type='button'
                            onClick={() => field.onChange(fmt.value)}
                            className={cn(
                              'rounded-xl border px-4 py-3 text-start transition-[background-color,border-color,transform] duration-200 active:scale-[0.99]',
                              field.value === fmt.value
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-muted/40'
                            )}
                          >
                            <p className='text-sm font-medium'>{fmt.label}</p>
                            <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
                              {fmt.description}
                            </p>
                          </button>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='synopsisVn'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Synopsis (VN)
                        <RequiredMark />
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          className='min-h-28 leading-relaxed'
                          placeholder='Short description readers will see in the catalog...'
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className='grid gap-4'>
                  <FormField
                    control={form.control}
                    name='status'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Status
                          <RequiredMark />
                        </FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='ongoing'>Ongoing</SelectItem>
                            <SelectItem value='completed'>Completed</SelectItem>
                            <SelectItem value='hiatus'>Hiatus</SelectItem>
                            <SelectItem value='upcoming'>Upcoming</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name='ageRating'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Age rating
                          <RequiredMark />
                        </FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Select rating' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value='all'>All ages</SelectItem>
                            <SelectItem value='13+'>13+</SelectItem>
                            <SelectItem value='16+'>16+</SelectItem>
                            <SelectItem value='18+'>18+</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </section>

              <section className='grid gap-3'>
                <div>
                  <h3 className='text-sm font-medium'>
                    Genres
                    <RequiredMark />
                  </h3>
                  <p className='text-xs text-muted-foreground'>
                    Select at least one genre for catalog filtering.
                  </p>
                </div>
                <FormField
                  control={form.control}
                  name='genreIds'
                  render={({ field }) => (
                    <FormItem>
                      <BezelCard padding='sm'>
                        <div className='grid max-h-40 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3'>
                          {genres.map((genre) => {
                            const checked = field.value.includes(genre.id)
                            return (
                              <label
                                key={genre.id}
                                className='flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-muted/40'
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(c) => {
                                    if (c) {
                                      field.onChange([...field.value, genre.id])
                                    } else {
                                      field.onChange(
                                        field.value.filter((id) => id !== genre.id)
                                      )
                                    }
                                  }}
                                />
                                <span className='truncate'>{genre.name}</span>
                              </label>
                            )
                          })}
                          {!genres.length && (
                            <p className='col-span-full text-sm text-muted-foreground'>
                              No genres configured yet.
                            </p>
                          )}
                        </div>
                      </BezelCard>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </section>

              <section className='grid gap-4'>
                <h3 className='text-sm font-medium'>SEO</h3>
                <FormField
                  control={form.control}
                  name='seoSlug'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL slug</FormLabel>
                      <FormControl>
                        <Input placeholder='auto-generated from title if empty' {...field} />
                      </FormControl>
                      <FormDescription>
                        Preview: /series/{seoSlug || slugify(titleVn) || 'your-slug'}
                      </FormDescription>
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
            className='rounded-full'
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type='submit'
            form='series-create-form'
            className='group rounded-full px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
            disabled={createMutation.isPending}
          >
            {createMutation.isPending ? 'Creating...' : 'Create series'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
