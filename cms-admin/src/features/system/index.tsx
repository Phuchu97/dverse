import { useEffect, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Send, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  systemApi,
  type CacheScope,
  type NotificationCampaign,
  type NotificationRule,
  type ServiceLink,
} from '@/lib/api/system'
import {
  formatAllowedNotificationVars,
  type NotificationTemplateValidationError,
  validateNotificationRuleTemplates,
} from '@/lib/notification-rule-template'
import { handleServerError } from '@/lib/handle-server-error'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CampaignFormDialog } from './components/campaign-form-dialog'

// ---------------- Campaigns (9.1) ----------------

const STATUS_VARIANT: Record<
  NotificationCampaign['status'],
  'default' | 'secondary' | 'outline' | 'destructive'
> = {
  draft: 'outline',
  scheduled: 'secondary',
  sending: 'secondary',
  sent: 'default',
  failed: 'destructive',
}

function CampaignsPanel() {
  const { t } = useTranslation('system')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canSend = usePermission('notification.send')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<NotificationCampaign | null>(null)
  const [deleteTarget, setDeleteTarget] =
    useState<NotificationCampaign | null>(null)
  const [sendTarget, setSendTarget] = useState<NotificationCampaign | null>(
    null
  )
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['system', 'campaigns', page],
    queryFn: async () =>
      (await systemApi.listCampaigns({ page, perPage: pageSize })).data,
    refetchInterval: 15000,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['system', 'campaigns'] })

  const deleteMutation = useMutation({
    mutationFn: (item: NotificationCampaign) =>
      systemApi.deleteCampaign(item.id),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('campaign.deleted'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const sendMutation = useMutation({
    mutationFn: (item: NotificationCampaign) =>
      systemApi.sendCampaign(item.id),
    onSuccess: () => {
      invalidate()
      setSendTarget(null)
      toast.success(t('campaign.sendTriggered'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const fmtDate = (v?: string) =>
    v ? new Date(v).toLocaleString('vi-VN') : '—'

  return (
    <>
      <CmsDataTable
        actions={
          canSend ? (
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className='me-2 h-4 w-4' />
              {t('campaign.add')}
            </Button>
          ) : undefined
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        empty={<CmsListEmptyState title={t('campaign.empty')} />}
        pagination={{ page, pageSize, total, onPageChange: setPage }}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('campaign.columns.title')}</TableHead>
              <TableHead>{t('campaign.columns.audience')}</TableHead>
              <TableHead>{t('campaign.columns.status')}</TableHead>
              <TableHead>{t('campaign.columns.sentCount')}</TableHead>
              <TableHead>{t('campaign.columns.scheduledAt')}</TableHead>
              <TableHead>{t('campaign.columns.createdAt')}</TableHead>
              {canSend && (
                <TableHead className='text-end'>
                  {t('campaign.columns.actions')}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => {
              const editable =
                item.status === 'draft' || item.status === 'scheduled'
              return (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className='max-w-[16rem] truncate font-medium'>
                      {item.title}
                    </div>
                    <div className='max-w-[16rem] truncate text-xs text-muted-foreground'>
                      {item.body}
                    </div>
                  </TableCell>
                  <TableCell className='text-sm'>
                    {t(`campaign.audience.${item.audienceType}`)}
                    {item.audienceSeries ? (
                      <div className='max-w-[10rem] truncate text-xs text-muted-foreground'>
                        {item.audienceSeries.titleVn}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[item.status]}>
                      {t(`campaign.status.${item.status}`)}
                    </Badge>
                  </TableCell>
                  <TableCell className='text-sm tabular-nums'>
                    {item.status === 'sent' ? item.sentCount : '—'}
                  </TableCell>
                  <TableCell className='text-xs text-muted-foreground'>
                    {fmtDate(item.scheduledAt)}
                  </TableCell>
                  <TableCell className='text-xs text-muted-foreground'>
                    {fmtDate(item.createdAt)}
                  </TableCell>
                  {canSend && (
                    <TableCell>
                      <div className='flex justify-end gap-1'>
                        {editable && (
                          <>
                            <Button
                              variant='ghost'
                              size='icon'
                              title={t('campaign.send')}
                              onClick={() => setSendTarget(item)}
                            >
                              <Send className='h-4 w-4' />
                            </Button>
                            <Button
                              variant='ghost'
                              size='icon'
                              title={tc('edit')}
                              onClick={() => {
                                setEditing(item)
                                setDialogOpen(true)
                              }}
                            >
                              <Pencil className='h-4 w-4' />
                            </Button>
                            <Button
                              variant='ghost'
                              size='icon'
                              title={tc('delete')}
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className='h-4 w-4 text-destructive' />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </CmsDataTable>

      <CampaignFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        onSuccess={invalidate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('campaign.deleteTitle')}
        desc={t('campaign.deleteDesc', { title: deleteTarget?.title ?? '' })}
        confirmText={tc('delete')}
        destructive
        handleConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        isLoading={deleteMutation.isPending}
      />

      <ConfirmDialog
        open={!!sendTarget}
        onOpenChange={(open) => !open && setSendTarget(null)}
        title={t('campaign.sendConfirmTitle')}
        desc={t('campaign.sendConfirmDesc', { title: sendTarget?.title ?? '' })}
        confirmText={t('campaign.send')}
        handleConfirm={() => sendTarget && sendMutation.mutate(sendTarget)}
        isLoading={sendMutation.isPending}
      />
    </>
  )
}

// ---------------- Notification rules (9.1) ----------------

function templateValidationMessage(
  t: (key: string, options?: Record<string, string>) => string,
  eventType: NotificationRule['eventType'],
  error: NotificationTemplateValidationError
): string {
  const allowed = formatAllowedNotificationVars(eventType)
  switch (error.type) {
    case 'empty':
      return t('rules.validation.empty')
    case 'spaces':
      return t('rules.validation.spaces')
    case 'invalidName':
      return t('rules.validation.invalidName', { name: error.raw })
    case 'unknown':
      return t('rules.validation.unknown', {
        name: error.name,
        allowed,
      })
    case 'malformed':
      return t('rules.validation.malformed')
  }
}

function RuleCard({ rule }: { rule: NotificationRule }) {
  const { t } = useTranslation('system')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canEdit = usePermission('system.edit')
  const [editOpen, setEditOpen] = useState(false)
  const [titleTemplate, setTitleTemplate] = useState(rule.titleTemplate)
  const [bodyTemplate, setBodyTemplate] = useState(rule.bodyTemplate)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [bodyError, setBodyError] = useState<string | null>(null)

  useEffect(() => {
    if (!editOpen) return
    setTitleTemplate(rule.titleTemplate)
    setBodyTemplate(rule.bodyTemplate)
    setTitleError(null)
    setBodyError(null)
  }, [editOpen, rule])

  const validateTemplates = (
    nextTitle = titleTemplate,
    nextBody = bodyTemplate
  ) => {
    const result = validateNotificationRuleTemplates(
      rule.eventType,
      nextTitle,
      nextBody
    )
    if (!result) {
      setTitleError(null)
      setBodyError(null)
      return true
    }
    const message = templateValidationMessage(t, rule.eventType, result.error)
    if (result.field === 'titleTemplate') {
      setTitleError(message)
      setBodyError(null)
    } else {
      setTitleError(null)
      setBodyError(message)
    }
    return false
  }

  const mutation = useMutation({
    mutationFn: (data: Partial<NotificationRule>) =>
      systemApi.updateNotificationRule(rule.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['system', 'notification-rules'],
      })
      setEditOpen(false)
      toast.success(t('rules.saved'))
    },
    onError: (error) => handleServerError(error),
  })

  const handleSave = () => {
    if (!validateTemplates()) return
    mutation.mutate({ titleTemplate, bodyTemplate })
  }

  return (
    <Card>
      <CardHeader className='flex flex-row items-start justify-between gap-4 space-y-0'>
        <div>
          <CardTitle className='text-base'>
            {t(`rules.eventType.${rule.eventType}`)}
          </CardTitle>
          <CardDescription className='mt-1'>
            {t(`rules.eventDesc.${rule.eventType}`)}
          </CardDescription>
        </div>
        <Switch
          checked={rule.enabled}
          disabled={!canEdit || mutation.isPending}
          onCheckedChange={(enabled) => mutation.mutate({ enabled })}
        />
      </CardHeader>
      <CardContent className='space-y-2'>
        <div className='rounded-md bg-muted/50 p-3 text-sm'>
          <p className='font-medium'>{rule.titleTemplate}</p>
          <p className='mt-1 text-muted-foreground'>{rule.bodyTemplate}</p>
        </div>
        {canEdit && (
          <Button variant='outline' size='sm' onClick={() => setEditOpen(true)}>
            <Pencil className='me-2 h-3.5 w-3.5' />
            {tc('edit')}
          </Button>
        )}

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent className='sm:max-w-lg'>
            <DialogHeader>
              <DialogTitle>{t(`rules.eventType.${rule.eventType}`)}</DialogTitle>
            </DialogHeader>
            <div className='grid gap-4'>
              <div className='grid gap-2'>
                <Label>{t('rules.fields.titleTemplate')}</Label>
                <Input
                  value={titleTemplate}
                  aria-invalid={!!titleError}
                  onChange={(e) => {
                    const value = e.target.value
                    setTitleTemplate(value)
                    validateTemplates(value, bodyTemplate)
                  }}
                />
                {titleError ? (
                  <p className='text-xs text-destructive'>{titleError}</p>
                ) : null}
              </div>
              <div className='grid gap-2'>
                <Label>{t('rules.fields.bodyTemplate')}</Label>
                <Textarea
                  rows={3}
                  value={bodyTemplate}
                  aria-invalid={!!bodyError}
                  onChange={(e) => {
                    const value = e.target.value
                    setBodyTemplate(value)
                    validateTemplates(titleTemplate, value)
                  }}
                />
                {bodyError ? (
                  <p className='text-xs text-destructive'>{bodyError}</p>
                ) : (
                  <p className='text-xs text-muted-foreground'>
                    {t(`rules.fields.templateHint.${rule.eventType}`)}
                  </p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                type='button'
                variant='outline'
                onClick={() => setEditOpen(false)}
              >
                {tc('cancel')}
              </Button>
              <Button
                type='button'
                disabled={
                  mutation.isPending || !!titleError || !!bodyError
                }
                onClick={handleSave}
              >
                {tc('save')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}

function NotificationRulesPanel() {
  const { data, isLoading } = useQuery({
    queryKey: ['system', 'notification-rules'],
    queryFn: async () => (await systemApi.listNotificationRules()).data,
  })

  if (isLoading) return <Skeleton className='h-64 w-full max-w-2xl' />

  return (
    <div className='grid max-w-2xl gap-4'>
      {(data?.items ?? []).map((rule) => (
        <RuleCard key={rule.id} rule={rule} />
      ))}
    </div>
  )
}

// ---------------- Cache (9.2) ----------------

const CACHE_SCOPES: CacheScope[] = [
  'all',
  'home',
  'series',
  'metadata',
  'rankings',
]

function CachePanel() {
  const { t } = useTranslation('system')
  const { t: tc } = useTranslation('common')
  const [confirmScope, setConfirmScope] = useState<CacheScope | null>(null)

  const mutation = useMutation({
    mutationFn: (scope: CacheScope) => systemApi.clearCache(scope),
    onSuccess: (_, scope) => {
      setConfirmScope(null)
      toast.success(t('cache.cleared', { scope: t(`cache.scopes.${scope}`) }))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <>
      <div className='grid max-w-3xl gap-4 sm:grid-cols-2'>
        {CACHE_SCOPES.map((scope) => (
          <Card key={scope} className={scope === 'all' ? 'sm:col-span-2' : ''}>
            <CardHeader>
              <CardTitle className='text-base'>
                {t(`cache.scopes.${scope}`)}
              </CardTitle>
              <CardDescription>{t(`cache.scopeDesc.${scope}`)}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant={scope === 'all' ? 'destructive' : 'outline'}
                onClick={() => setConfirmScope(scope)}
                disabled={mutation.isPending}
              >
                <Trash2 className='me-2 h-4 w-4' />
                {t('cache.clear')}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={!!confirmScope}
        onOpenChange={(open) => !open && setConfirmScope(null)}
        title={t('cache.confirmTitle')}
        desc={t('cache.confirmDesc', {
          scope: confirmScope ? t(`cache.scopes.${confirmScope}`) : '',
        })}
        confirmText={t('cache.clear')}
        destructive={confirmScope === 'all'}
        handleConfirm={() => confirmScope && mutation.mutate(confirmScope)}
        isLoading={mutation.isPending}
      />
    </>
  )
}

// ---------------- Service links (9.3) ----------------

const LINK_CATEGORIES = ['social', 'app', 'partner', 'other'] as const

type ServiceLinkForm = {
  label: string
  category: string
  platform: string
  url: string
  icon: string
  isVisible: boolean
}

function ServiceLinksPanel() {
  const { t } = useTranslation('system')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canEdit = usePermission('system.edit')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ServiceLink | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ServiceLink | null>(null)
  const [form, setForm] = useState<ServiceLinkForm>({
    label: '',
    category: 'social',
    platform: '',
    url: '',
    icon: '',
    isVisible: true,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['system', 'service-links'],
    queryFn: async () => (await systemApi.listServiceLinks()).data,
  })

  const items = data?.items ?? []
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['system', 'service-links'] })

  useEffect(() => {
    if (!dialogOpen) return
    setForm({
      label: editing?.label ?? '',
      category: editing?.category ?? 'social',
      platform: editing?.platform ?? '',
      url: editing?.url ?? '',
      icon: editing?.icon ?? '',
      isVisible: editing?.isVisible ?? true,
    })
  }, [dialogOpen, editing])

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? systemApi.updateServiceLink(editing.id, {
            ...form,
            sortOrder: editing.sortOrder,
          })
        : systemApi.createServiceLink(form),
    onSuccess: () => {
      invalidate()
      setDialogOpen(false)
      toast.success(
        editing ? t('serviceLinks.updated') : t('serviceLinks.created')
      )
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const visibilityMutation = useMutation({
    mutationFn: ({
      item,
      isVisible,
    }: {
      item: ServiceLink
      isVisible: boolean
    }) =>
      systemApi.updateServiceLink(item.id, {
        label: item.label,
        category: item.category,
        platform: item.platform,
        url: item.url,
        icon: item.icon,
        sortOrder: item.sortOrder,
        isVisible,
      }),
    onSuccess: invalidate,
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: ServiceLink) => systemApi.deleteServiceLink(item.id),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('serviceLinks.deleted'))
    },
    onError: () => toast.error(tc('somethingWentWrong')),
  })

  return (
    <>
      <CmsDataTable
        actions={
          canEdit ? (
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className='me-2 h-4 w-4' />
              {t('serviceLinks.add')}
            </Button>
          ) : undefined
        }
        isLoading={isLoading}
        isEmpty={!isLoading && items.length === 0}
        empty={<CmsListEmptyState title={t('serviceLinks.empty')} />}
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('serviceLinks.columns.label')}</TableHead>
              <TableHead>{t('serviceLinks.columns.category')}</TableHead>
              <TableHead>{t('serviceLinks.columns.url')}</TableHead>
              <TableHead>{t('serviceLinks.columns.visible')}</TableHead>
              {canEdit && (
                <TableHead className='text-end'>
                  {t('serviceLinks.columns.actions')}
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className='font-medium'>{item.label}</div>
                  {item.platform ? (
                    <div className='text-xs text-muted-foreground'>
                      {item.platform}
                    </div>
                  ) : null}
                </TableCell>
                <TableCell className='text-sm'>
                  {t(`serviceLinks.categories.${item.category}` as never, {
                    defaultValue: item.category,
                  })}
                </TableCell>
                <TableCell className='max-w-[18rem]'>
                  <a
                    href={item.url}
                    target='_blank'
                    rel='noreferrer'
                    className='block truncate text-sm text-primary hover:underline'
                  >
                    {item.url}
                  </a>
                </TableCell>
                <TableCell>
                  <Switch
                    checked={item.isVisible}
                    disabled={!canEdit || visibilityMutation.isPending}
                    onCheckedChange={(isVisible) =>
                      visibilityMutation.mutate({ item, isVisible })
                    }
                  />
                </TableCell>
                {canEdit && (
                  <TableCell>
                    <div className='flex justify-end gap-1'>
                      <Button
                        variant='ghost'
                        size='icon'
                        onClick={() => {
                          setEditing(item)
                          setDialogOpen(true)
                        }}
                      >
                        <Pencil className='h-4 w-4' />
                      </Button>
                      <Button
                        variant='ghost'
                        size='icon'
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className='h-4 w-4 text-destructive' />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CmsDataTable>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>
              {editing ? t('serviceLinks.edit') : t('serviceLinks.add')}
            </DialogTitle>
          </DialogHeader>
          <div className='grid gap-4'>
            <div className='grid gap-2'>
              <Label>{t('serviceLinks.fields.label')}</Label>
              <Input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t('serviceLinks.fields.category')}</Label>
              <Select
                value={form.category}
                onValueChange={(category) => setForm({ ...form, category })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LINK_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {t(`serviceLinks.categories.${cat}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='grid gap-2'>
              <Label>{t('serviceLinks.fields.platform')}</Label>
              <Input
                value={form.platform}
                onChange={(e) => setForm({ ...form, platform: e.target.value })}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t('serviceLinks.fields.url')}</Label>
              <Input
                value={form.url}
                placeholder='https://…'
                onChange={(e) => setForm({ ...form, url: e.target.value })}
              />
            </div>
            <div className='grid gap-2'>
              <Label>{t('serviceLinks.fields.icon')}</Label>
              <Input
                value={form.icon}
                onChange={(e) => setForm({ ...form, icon: e.target.value })}
              />
            </div>
            <div className='flex items-center gap-2'>
              <Switch
                checked={form.isVisible}
                onCheckedChange={(isVisible) =>
                  setForm({ ...form, isVisible })
                }
              />
              <Label>{t('serviceLinks.fields.visible')}</Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              onClick={() => setDialogOpen(false)}
            >
              {tc('cancel')}
            </Button>
            <Button
              type='button'
              disabled={
                !form.label.trim() || !form.url.trim() || saveMutation.isPending
              }
              onClick={() => saveMutation.mutate()}
            >
              {tc('save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('serviceLinks.deleteTitle')}
        desc={t('serviceLinks.deleteDesc', {
          label: deleteTarget?.label ?? '',
        })}
        confirmText={tc('delete')}
        destructive
        handleConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        isLoading={deleteMutation.isPending}
      />
    </>
  )
}

// ---------------- Pages ----------------

export function SystemNotificationsPage() {
  const { t } = useTranslation('system')
  return (
    <SystemPageShell
      title={t('pages.notifications.title')}
      description={t('pages.notifications.description')}
    >
      <CampaignsPanel />
    </SystemPageShell>
  )
}

export function SystemNotificationRulesPage() {
  const { t } = useTranslation('system')
  return (
    <SystemPageShell
      title={t('pages.notificationRules.title')}
      description={t('pages.notificationRules.description')}
    >
      <NotificationRulesPanel />
    </SystemPageShell>
  )
}

export function SystemCachePage() {
  const { t } = useTranslation('system')
  return (
    <SystemPageShell
      title={t('pages.cache.title')}
      description={t('pages.cache.description')}
    >
      <CachePanel />
    </SystemPageShell>
  )
}

export function SystemServiceLinksPage() {
  const { t } = useTranslation('system')
  return (
    <SystemPageShell
      title={t('pages.serviceLinks.title')}
      description={t('pages.serviceLinks.description')}
    >
      <ServiceLinksPanel />
    </SystemPageShell>
  )
}

export function SystemAppConfigPage() {
  const { t } = useTranslation('system')
  return (
    <SystemPageShell title={t('pages.appConfig.title')} description=''>
      {null}
    </SystemPageShell>
  )
}

function SystemPageShell({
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
