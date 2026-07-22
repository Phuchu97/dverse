import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRightIcon, PlusIcon } from '@radix-ui/react-icons'
import { useForm } from 'react-hook-form'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  layoutApi,
  type Banner,
  type ContactSettings,
  type FaqItem,
  type InfoPageSection,
} from '@/lib/api/layout'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CmsDataTable } from '@/components/cms/cms-data-table'
import { CmsListEmptyState } from '@/components/cms/cms-list-empty-state'
import { CmsPageHeader } from '@/components/cms/cms-page-header'
import { ConfigDrawer } from '@/components/config-drawer'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { BannerFormDialog } from './components/banner-form-dialog'
import { BannerSortableTable } from './components/banner-sortable-table'
import { FaqSortableTable } from './components/faq-sortable-table'

const INFO_SLUGS = ['chinh-sach', 'dieu-khoan', 'lien-he'] as const
type InfoSlug = (typeof INFO_SLUGS)[number]

function formatSchedule(startsAt?: string, endsAt?: string) {
  if (!startsAt && !endsAt) return '—'
  const fmt = (v?: string) =>
    v
      ? new Date(v).toLocaleString('vi-VN', {
          dateStyle: 'short',
          timeStyle: 'short',
        })
      : '∞'
  return `${fmt(startsAt)} → ${fmt(endsAt)}`
}

function BannerAddButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      className='group px-6 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98]'
      onClick={onClick}
    >
      <PlusIcon className='me-2 h-4 w-4' />
      {label}
      <span className='ms-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/10 transition-[transform] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-0.5 group-hover:-translate-y-px'>
        <ArrowRightIcon className='h-3.5 w-3.5' />
      </span>
    </Button>
  )
}

function BannersPanel() {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canCreate = usePermission('layout.create')
  const canEdit = usePermission('layout.edit')
  const canDelete = usePermission('layout.delete')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Banner | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null)
  const pageSize = 100

  const { data, isLoading } = useQuery({
    queryKey: ['layout', 'banners', search, page],
    queryFn: async () =>
      (await layoutApi.listBanners({ search, page, perPage: pageSize })).data,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const canReorder = canEdit && !search.trim() && total <= pageSize
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['layout', 'banners'] })

  const visibilityMutation = useMutation({
    mutationFn: ({ item, isVisible }: { item: Banner; isVisible: boolean }) =>
      layoutApi.setBannerVisibility(item.id, isVisible),
    onSuccess: invalidate,
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: Banner) => layoutApi.removeBanner(item.id),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('banner.deleted'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const openCreate = () => {
    setEditing(null)
    setDialogOpen(true)
  }

  return (
    <>
      <CmsDataTable
        search={{
          value: search,
          onChange: (value) => {
            setSearch(value)
            setPage(1)
          },
        }}
        actions={
          canCreate ? (
            <BannerAddButton label={t('banner.add')} onClick={openCreate} />
          ) : undefined
        }
        hint={
          canReorder
            ? ''
            : items.length >= 2 && search.trim()
              ? t('banner.reorderDisabledSearch')
              : undefined
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        hasActiveFilters={Boolean(search.trim())}
        searchQuery={search}
        onClearFilters={() => {
          setSearch('')
          setPage(1)
        }}
        empty={
          <CmsListEmptyState
            title={t('banner.empty')}
            action={
              canCreate ? (
                <BannerAddButton label={t('banner.add')} onClick={openCreate} />
              ) : undefined
            }
          />
        }
        pagination={{ page, pageSize, total, onPageChange: setPage }}
      >
        <BannerSortableTable
          items={items}
          canReorder={canReorder}
          canEdit={canEdit}
          canDelete={canDelete}
          onEdit={(item) => {
            setEditing(item)
            setDialogOpen(true)
          }}
          onDelete={setDeleteTarget}
          onVisibilityChange={(item, isVisible) =>
            visibilityMutation.mutate({ item, isVisible })
          }
          onReordered={invalidate}
          visibilityPending={visibilityMutation.isPending}
          formatSchedule={formatSchedule}
        />
      </CmsDataTable>

      <BannerFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        onSuccess={invalidate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('banner.deleteTitle')}
        desc={t('banner.deleteDesc', { title: deleteTarget?.title ?? '' })}
        confirmText={tc('delete')}
        destructive
        handleConfirm={() =>
          deleteTarget && deleteMutation.mutate(deleteTarget)
        }
        isLoading={deleteMutation.isPending}
      />
    </>
  )
}

function InfoPageEditor({ slug }: { slug: InfoSlug }) {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const canEdit = usePermission('layout.edit')
  const queryClient = useQueryClient()

  const { data: page, isLoading } = useQuery({
    queryKey: ['layout', 'info-page', slug],
    queryFn: async () => (await layoutApi.getInfoPage(slug)).data,
  })

  const form = useForm<{
    title: string
    eyebrow: string
    intro: string
    sections: InfoPageSection[]
    isVisible: boolean
  }>({
    defaultValues: {
      title: '',
      eyebrow: '',
      intro: '',
      sections: [],
      isVisible: true,
    },
  })

  useEffect(() => {
    if (!page) return
    form.reset({
      title: page.title,
      eyebrow: page.eyebrow ?? '',
      intro: page.intro ?? '',
      sections: page.sections ?? [],
      isVisible: page.isVisible,
    })
  }, [page, form])

  const mutation = useMutation({
    mutationFn: (values: {
      title: string
      eyebrow: string
      intro: string
      sections: InfoPageSection[]
      isVisible: boolean
    }) => layoutApi.updateInfoPage(slug, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['layout', 'info-page', slug] })
      toast.success(t('infoPages.saved'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const sections = form.watch('sections')

  if (isLoading) return <Skeleton className='h-64 w-full' />

  return (
    <form
      className='max-w-2xl space-y-4'
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
    >
      <div className='grid gap-2'>
        <Label>{t('infoPages.fields.title')}</Label>
        <Input
          {...form.register('title', { required: true })}
          disabled={!canEdit}
        />
      </div>
      <div className='grid gap-2'>
        <Label>{t('infoPages.fields.eyebrow')}</Label>
        <Input {...form.register('eyebrow')} disabled={!canEdit} />
      </div>
      <div className='grid gap-2'>
        <Label>{t('infoPages.fields.intro')}</Label>
        <Textarea rows={3} {...form.register('intro')} disabled={!canEdit} />
      </div>

      <div className='space-y-3'>
        <Label>{t('infoPages.fields.sections')}</Label>
        {sections.map((_, i) => (
          <div key={i} className='space-y-2 rounded-lg border p-4'>
            <div className='flex items-center justify-between gap-2'>
              <span className='text-sm font-medium'>#{i + 1}</span>
              {canEdit && (
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  onClick={() =>
                    form.setValue(
                      'sections',
                      sections.filter((__, idx) => idx !== i)
                    )
                  }
                >
                  <Minus className='h-4 w-4' />
                </Button>
              )}
            </div>
            <Input
              placeholder={t('infoPages.fields.sectionHeading')}
              value={sections[i]?.heading ?? ''}
              onChange={(e) => {
                const next = [...sections]
                next[i] = {
                  ...next[i],
                  heading: e.target.value,
                  body: next[i]?.body ?? '',
                }
                form.setValue('sections', next)
              }}
              disabled={!canEdit}
            />
            <Textarea
              rows={4}
              placeholder={t('infoPages.fields.sectionBody')}
              value={sections[i]?.body ?? ''}
              onChange={(e) => {
                const next = [...sections]
                next[i] = {
                  ...next[i],
                  body: e.target.value,
                  heading: next[i]?.heading,
                }
                form.setValue('sections', next)
              }}
              disabled={!canEdit}
            />
          </div>
        ))}
        {canEdit && (
          <Button
            type='button'
            variant='outline'
            onClick={() =>
              form.setValue('sections', [...sections, { body: '' }])
            }
          >
            <Plus className='me-2 h-4 w-4' />
            {t('infoPages.fields.addSection')}
          </Button>
        )}
      </div>

      <div className='flex items-center gap-2'>
        <Switch
          checked={form.watch('isVisible')}
          onCheckedChange={(v) => form.setValue('isVisible', v)}
          disabled={!canEdit}
        />
        <Label>{t('infoPages.fields.visible')}</Label>
      </div>

      {canEdit && (
        <Button type='submit' disabled={mutation.isPending}>
          {tc('save')}
        </Button>
      )}
    </form>
  )
}

function InfoPagesPanel() {
  const { t } = useTranslation('layout')
  const [slug, setSlug] = useState<InfoSlug>('chinh-sach')

  return (
    <div className='space-y-4'>
      <Tabs value={slug} onValueChange={(v) => setSlug(v as InfoSlug)}>
        <TabsList>
          {INFO_SLUGS.map((s) => (
            <TabsTrigger key={s} value={s}>
              {t(`infoPages.${s}`)}
            </TabsTrigger>
          ))}
        </TabsList>
        {INFO_SLUGS.map((s) => (
          <TabsContent key={s} value={s} className='mt-4'>
            <InfoPageEditor slug={s} />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}

type FaqFormValues = { question: string; answer: string }

function FaqPanel() {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canCreate = usePermission('layout.create')
  const canEdit = usePermission('layout.edit')
  const canDelete = usePermission('layout.delete')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<FaqItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<FaqItem | null>(null)
  const pageSize = 100

  const form = useForm<FaqFormValues>({
    defaultValues: { question: '', answer: '' },
  })

  const { data, isLoading } = useQuery({
    queryKey: ['layout', 'faq', search, page],
    queryFn: async () =>
      (await layoutApi.listFaq({ search, page, perPage: pageSize })).data,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const canReorder = canEdit && !search.trim() && total <= pageSize
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['layout', 'faq'] })

  useEffect(() => {
    if (!dialogOpen) return
    form.reset({
      question: editing?.question ?? '',
      answer: editing?.answer ?? '',
    })
  }, [dialogOpen, editing, form])

  const saveMutation = useMutation({
    mutationFn: (values: FaqFormValues) =>
      editing
        ? layoutApi.updateFaq(editing.id, values)
        : layoutApi.createFaq(values),
    onSuccess: () => {
      invalidate()
      setDialogOpen(false)
      toast.success(editing ? t('faq.updated') : t('faq.created'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const visibilityMutation = useMutation({
    mutationFn: ({ item, isVisible }: { item: FaqItem; isVisible: boolean }) =>
      layoutApi.setFaqVisibility(item.id, isVisible),
    onSuccess: invalidate,
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: FaqItem) => layoutApi.removeFaq(item.id),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('faq.deleted'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <>
      <CmsDataTable
        search={{
          value: search,
          onChange: (value) => {
            setSearch(value)
            setPage(1)
          },
        }}
        actions={
          canCreate ? (
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className='me-2 h-4 w-4' />
              {t('faq.add')}
            </Button>
          ) : undefined
        }
        hint={
          canReorder
            ? ''
            : items.length >= 2 && search.trim()
              ? t('faq.reorderDisabledSearch')
              : undefined
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        hasActiveFilters={Boolean(search.trim())}
        searchQuery={search}
        onClearFilters={() => {
          setSearch('')
          setPage(1)
        }}
        empty={
          <CmsListEmptyState
            title={t('faq.empty')}
            action={
              canCreate ? (
                <Button
                  onClick={() => {
                    setEditing(null)
                    setDialogOpen(true)
                  }}
                >
                  <Plus className='me-2 h-4 w-4' />
                  {t('faq.add')}
                </Button>
              ) : undefined
            }
          />
        }
        pagination={{ page, pageSize, total, onPageChange: setPage }}
      >
        <FaqSortableTable
          items={items}
          canReorder={canReorder}
          canEdit={canEdit}
          canDelete={canDelete}
          onEdit={(item) => {
            setEditing(item)
            setDialogOpen(true)
          }}
          onDelete={setDeleteTarget}
          onVisibilityChange={(item, isVisible) =>
            visibilityMutation.mutate({ item, isVisible })
          }
          onReordered={invalidate}
          visibilityPending={visibilityMutation.isPending}
        />
      </CmsDataTable>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>{editing ? t('faq.edit') : t('faq.add')}</DialogTitle>
          </DialogHeader>
          <form
            className='grid gap-4'
            onSubmit={form.handleSubmit((values) =>
              saveMutation.mutate(values)
            )}
          >
            <div className='grid gap-2'>
              <Label>{t('faq.fields.question')}</Label>
              <Input {...form.register('question', { required: true })} />
            </div>
            <div className='grid gap-2'>
              <Label>{t('faq.fields.answer')}</Label>
              <Textarea
                rows={5}
                {...form.register('answer', { required: true })}
              />
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setDialogOpen(false)}
              >
                {tc('cancel')}
              </Button>
              <Button type='submit' disabled={saveMutation.isPending}>
                {tc('save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('faq.deleteTitle')}
        desc={t('faq.deleteDesc', { question: deleteTarget?.question ?? '' })}
        confirmText={tc('delete')}
        destructive
        handleConfirm={() =>
          deleteTarget && deleteMutation.mutate(deleteTarget)
        }
        isLoading={deleteMutation.isPending}
      />
    </>
  )
}

function ContactPanel() {
  const { t } = useTranslation('layout')
  const { t: tc } = useTranslation('common')
  const canEdit = usePermission('layout.edit')
  const queryClient = useQueryClient()
  const [msgPage, setMsgPage] = useState(1)
  const pageSize = 20

  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ['layout', 'contact-settings'],
    queryFn: async () => (await layoutApi.getContactSettings()).data,
  })

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['layout', 'contact-messages', msgPage],
    queryFn: async () =>
      (
        await layoutApi.listContactMessages({
          page: msgPage,
          perPage: pageSize,
        })
      ).data,
  })

  const form = useForm<ContactSettings>({
    defaultValues: {
      id: '',
      formEnabled: true,
      updatedAt: '',
    },
  })

  useEffect(() => {
    if (!settings) return
    form.reset(settings)
  }, [settings, form])

  const saveMutation = useMutation({
    mutationFn: (values: ContactSettings) =>
      layoutApi.updateContactSettings({
        supportEmail: values.supportEmail,
        hotline: values.hotline,
        address: values.address,
        formEnabled: values.formEnabled,
        formIntro: values.formIntro,
        formSuccessMessage: values.formSuccessMessage,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['layout', 'contact-settings'],
      })
      toast.success(t('contact.saved'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      layoutApi.patchContactMessage(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['layout', 'contact-messages'],
      })
      toast.success(t('contact.statusUpdated'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const msgItems = messages?.items ?? []
  const msgTotal = messages?.total ?? 0

  return (
    <div className='space-y-10'>
      <section className='max-w-2xl space-y-4'>
        <h3 className='text-lg font-semibold'>{t('contact.settingsTitle')}</h3>
        {settingsLoading ? (
          <Skeleton className='h-48 w-full' />
        ) : (
          <form
            className='grid gap-4'
            onSubmit={form.handleSubmit((values) =>
              saveMutation.mutate(values)
            )}
          >
            <div className='grid gap-2'>
              <Label>{t('contact.fields.supportEmail')}</Label>
              <Input {...form.register('supportEmail')} disabled={!canEdit} />
            </div>
            <div className='grid gap-2'>
              <Label>{t('contact.fields.hotline')}</Label>
              <Input {...form.register('hotline')} disabled={!canEdit} />
            </div>
            <div className='grid gap-2'>
              <Label>{t('contact.fields.address')}</Label>
              <Textarea
                rows={2}
                {...form.register('address')}
                disabled={!canEdit}
              />
            </div>
            <div className='flex items-center gap-2'>
              <Switch
                checked={form.watch('formEnabled')}
                onCheckedChange={(v) => form.setValue('formEnabled', v)}
                disabled={!canEdit}
              />
              <Label>{t('contact.fields.formEnabled')}</Label>
            </div>
            <div className='grid gap-2'>
              <Label>{t('contact.fields.formIntro')}</Label>
              <Textarea
                rows={3}
                {...form.register('formIntro')}
                disabled={!canEdit}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t('contact.fields.formSuccessMessage')}</Label>
              <Textarea
                rows={2}
                {...form.register('formSuccessMessage')}
                disabled={!canEdit}
              />
            </div>
            {canEdit && (
              <Button type='submit' disabled={saveMutation.isPending}>
                {tc('save')}
              </Button>
            )}
          </form>
        )}
      </section>

      <section>
        <h3 className='mb-4 text-lg font-semibold'>
          {t('contact.messagesTitle')}
        </h3>
        <CmsDataTable
          isLoading={messagesLoading}
          isEmpty={!messagesLoading && msgItems.length === 0}
          empty={<CmsListEmptyState title={t('contact.emptyMessages')} />}
          pagination={{
            page: msgPage,
            pageSize,
            total: msgTotal,
            onPageChange: setMsgPage,
          }}
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('contact.columns.name')}</TableHead>
                <TableHead>{t('contact.columns.subject')}</TableHead>
                <TableHead>{t('contact.columns.status')}</TableHead>
                <TableHead>{t('contact.columns.createdAt')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {msgItems.map((msg) => (
                <TableRow key={msg.id}>
                  <TableCell>
                    <div className='font-medium'>{msg.name}</div>
                    <div className='text-xs text-muted-foreground'>
                      {[msg.email, msg.phone].filter(Boolean).join(' · ')}
                    </div>
                    <div className='mt-1 line-clamp-2 text-xs text-muted-foreground'>
                      {msg.message}
                    </div>
                  </TableCell>
                  <TableCell className='text-sm'>
                    {msg.subject || '—'}
                  </TableCell>
                  <TableCell>
                    {canEdit ? (
                      <Select
                        value={msg.status}
                        onValueChange={(status) =>
                          statusMutation.mutate({ id: msg.id, status })
                        }
                      >
                        <SelectTrigger className='h-10 w-32'>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='new'>
                            {t('contact.status.new')}
                          </SelectItem>
                          <SelectItem value='read'>
                            {t('contact.status.read')}
                          </SelectItem>
                          <SelectItem value='resolved'>
                            {t('contact.status.resolved')}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant='secondary'>
                        {t(
                          `contact.status.${msg.status as 'new' | 'read' | 'resolved'}`,
                          {
                            defaultValue: msg.status,
                          }
                        )}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className='text-xs text-muted-foreground'>
                    {new Date(msg.createdAt).toLocaleString('vi-VN')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CmsDataTable>
      </section>
    </div>
  )
}

export function LayoutBannersPage() {
  const { t } = useTranslation('layout')
  return (
    <LayoutPageShell
      title={t('pages.banners.title')}
      description={t('pages.banners.description')}
    >
      <BannersPanel />
    </LayoutPageShell>
  )
}

export function LayoutInfoPagesPage() {
  const { t } = useTranslation('layout')
  return (
    <LayoutPageShell
      title={t('pages.infoPages.title')}
      description={t('pages.infoPages.description')}
    >
      <InfoPagesPanel />
    </LayoutPageShell>
  )
}

export function LayoutFaqPage() {
  const { t } = useTranslation('layout')
  return (
    <LayoutPageShell
      title={t('pages.faq.title')}
      description={t('pages.faq.description')}
    >
      <FaqPanel />
    </LayoutPageShell>
  )
}

export function LayoutContactPage() {
  const { t } = useTranslation('layout')
  return (
    <LayoutPageShell
      title={t('pages.contact.title')}
      description={t('pages.contact.description')}
    >
      <ContactPanel />
    </LayoutPageShell>
  )
}

function LayoutPageShell({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  const containerRef = useGsapEntrance<HTMLDivElement>()

  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main
        ref={containerRef}
        className='mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-8 px-4 py-8 md:px-6'
      >
        <CmsPageHeader title={title} description={description} />
        {children}
      </Main>
    </>
  )
}
