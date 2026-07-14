import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  metadataApi,
  metadataIdParam,
  type MetadataItem,
  type MetadataType,
} from '@/lib/api/metadata'
import { useGsapEntrance } from '@/lib/gsap/useGsapEntrance'
import { usePermission } from '@/hooks/usePermission'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { MetadataFormDialog } from './components/metadata-form-dialog'

type TabConfig = {
  type: MetadataType
  labelKey: string
  creatable: boolean
  codeKeyed?: boolean
}

const TABS: TabConfig[] = [
  { type: 'genres', labelKey: 'tabs.genres', creatable: true },
  { type: 'tropes', labelKey: 'tabs.tropes', creatable: true },
  { type: 'authors', labelKey: 'tabs.authors', creatable: true },
  { type: 'publishers', labelKey: 'tabs.publishers', creatable: true },
  { type: 'countries', labelKey: 'tabs.countries', creatable: true },
  { type: 'translators', labelKey: 'tabs.translators', creatable: true },
  {
    type: 'content-formats',
    labelKey: 'tabs.contentFormats',
    creatable: false,
    codeKeyed: true,
  },
  {
    type: 'age-ratings',
    labelKey: 'tabs.ageRatings',
    creatable: false,
    codeKeyed: true,
  },
  { type: 'moods', labelKey: 'tabs.moods', creatable: true },
]

function MetadataTable({ tab }: { tab: TabConfig }) {
  const { t } = useTranslation('metadata')
  const { t: tc } = useTranslation('common')
  const queryClient = useQueryClient()
  const canCreate = usePermission('metadata.create')
  const canEdit = usePermission('metadata.edit')
  const canDelete = usePermission('metadata.delete')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<MetadataItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MetadataItem | null>(null)
  const pageSize = 20

  const { data, isLoading } = useQuery({
    queryKey: ['metadata', tab.type, search, page, pageSize],
    queryFn: async () =>
      (await metadataApi.list(tab.type, { search, page, perPage: pageSize }))
        .data,
  })

  const items = data?.items ?? []
  const total = data?.total ?? 0

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['metadata', tab.type] })

  const visibilityMutation = useMutation({
    mutationFn: ({
      item,
      isVisible,
    }: {
      item: MetadataItem
      isVisible: boolean
    }) =>
      metadataApi.setVisibility(
        tab.type,
        metadataIdParam(tab.type, item),
        isVisible
      ),
    onSuccess: () => {
      invalidate()
      toast.success(t('visibilityUpdated'))
    },
    onError: () => toast.error(tc('errorGeneric')),
  })

  const deleteMutation = useMutation({
    mutationFn: (item: MetadataItem) =>
      metadataApi.remove(tab.type, metadataIdParam(tab.type, item)),
    onSuccess: () => {
      invalidate()
      setDeleteTarget(null)
      toast.success(t('deleted'))
    },
    onError: () => {
      toast.error(tc('errorGeneric'))
    },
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
          tab.creatable && canCreate ? (
            <Button
              onClick={() => {
                setEditing(null)
                setDialogOpen(true)
              }}
            >
              <Plus className='me-2 h-4 w-4' />
              {t('addEntry')}
            </Button>
          ) : undefined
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
            title={t('empty')}
            description={t('emptyDescription')}
            action={
              tab.creatable && canCreate ? (
                <Button
                  onClick={() => {
                    setEditing(null)
                    setDialogOpen(true)
                  }}
                >
                  <Plus className='me-2 h-4 w-4' />
                  {t('addEntry')}
                </Button>
              ) : undefined
            }
          />
        }
        pagination={{ page, pageSize, total, onPageChange: setPage }}
        staggerRows
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('columns.name')}</TableHead>
              {tab.codeKeyed && <TableHead>{t('columns.code')}</TableHead>}
              <TableHead>{t('columns.visible')}</TableHead>
              <TableHead className='text-end'>{tc('actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={metadataIdParam(tab.type, item)}>
                <TableCell className='font-medium'>{item.name}</TableCell>
                {tab.codeKeyed && (
                  <TableCell>
                    <Badge variant='outline'>{item.code}</Badge>
                  </TableCell>
                )}
                <TableCell>
                  {canEdit ? (
                    <Switch
                      checked={item.isVisible}
                      onCheckedChange={(checked) =>
                        visibilityMutation.mutate({ item, isVisible: checked })
                      }
                      aria-label={t('columns.visible')}
                    />
                  ) : (
                    <Badge variant={item.isVisible ? 'default' : 'secondary'}>
                      {item.isVisible ? t('visible') : t('hidden')}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className='text-end'>
                  <div className='flex justify-end gap-1'>
                    {canEdit && (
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
                    )}
                    {canDelete && tab.creatable && (
                      <Button
                        variant='ghost'
                        size='icon'
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className='h-4 w-4' />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CmsDataTable>

      <MetadataFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        tab={tab}
        item={editing}
        onSuccess={invalidate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={t('deleteTitle')}
        desc={t('deleteDesc', { name: deleteTarget?.name ?? '' })}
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

export function MetadataManagement() {
  const { t } = useTranslation('metadata')
  const containerRef = useGsapEntrance<HTMLDivElement>()
  const [activeTab, setActiveTab] = useState<MetadataType>('genres')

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
        <CmsPageHeader title={t('title')} description={t('description')} />

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MetadataType)}
        >
          <TabsList className='h-auto flex-wrap justify-start gap-1'>
            {TABS.map((tab) => (
              <TabsTrigger key={tab.type} value={tab.type}>
                {t(tab.labelKey)}
              </TabsTrigger>
            ))}
          </TabsList>
          {TABS.map((tab) => (
            <TabsContent key={tab.type} value={tab.type} className='mt-4'>
              <MetadataTable tab={tab} />
            </TabsContent>
          ))}
        </Tabs>
      </Main>
    </>
  )
}
