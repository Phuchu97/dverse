'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { MessageSquare, Send, X } from 'lucide-react'
import { appApi } from '@/lib/api/app'
import { GuestGateDialog, useGuestGate } from '@/components/auth/guest-gate'
import { CommentItem } from './comment-item'
import { cn } from '@/lib/utils'

type CommentPanelProps = {
  chapterId: string
  open: boolean
  onClose: () => void
}

export function CommentPanel({ chapterId, open, onClose }: CommentPanelProps) {
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest')
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const queryClient = useQueryClient()
  const { open: gateOpen, setOpen: setGateOpen, requireAuth } = useGuestGate()

  const { data, isLoading } = useQuery({
    queryKey: ['comments', chapterId, sort],
    queryFn: () => appApi.listComments(chapterId, sort),
    enabled: open,
  })

  const createMutation = useMutation({
    mutationFn: () => appApi.createComment(chapterId, content),
    onSuccess: () => {
      setContent('')
      setError('')
      queryClient.invalidateQueries({ queryKey: ['comments', chapterId] })
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data
        ?.message
      setError(msg ?? 'Không thể gửi bình luận')
    },
  })

  if (!open) return null

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col justify-end bg-background/60 backdrop-blur-sm sm:justify-center sm:p-4">
        <div className="flex max-h-[85vh] flex-col rounded-t-xl bg-card ring-1 ring-border sm:mx-auto sm:max-w-lg sm:rounded-xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h3 className="font-medium">
              Bình luận {data?.total != null && `(${data.total})`}
            </h3>
            <button type="button" onClick={onClose} className="text-muted hover:text-foreground">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex gap-2 border-b border-border px-4 py-2">
            {(['newest', 'oldest'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSort(s)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs transition-colors',
                  sort === s ? 'bg-accent text-background' : 'text-muted hover:text-foreground'
                )}
              >
                {s === 'newest' ? 'Mới nhất' : 'Cũ nhất'}
              </button>
            ))}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {isLoading && <p className="text-center text-sm text-muted">Đang tải...</p>}
            {!isLoading && data?.items.length === 0 && (
              <p className="text-center text-sm text-muted">Chưa có bình luận. Hãy là người đầu tiên!</p>
            )}
            {data?.items.map((c) => (
              <CommentItem key={c.id} comment={c} chapterId={chapterId} />
            ))}
          </div>

          <div className="border-t border-border p-4">
            {error && <p className="mb-2 text-xs text-red-400">{error}</p>}
            <div className="flex gap-2">
              <input
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Viết bình luận..."
                className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-accent"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    requireAuth(() => content.trim() && createMutation.mutate())
                  }
                }}
              />
              <button
                type="button"
                onClick={() => requireAuth(() => content.trim() && createMutation.mutate())}
                disabled={createMutation.isPending}
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-background disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <GuestGateDialog open={gateOpen} onClose={() => setGateOpen(false)} action="bình luận" />
    </>
  )
}

export function CommentSection({ chapterId }: { chapterId: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-background shadow-lg sm:bottom-6"
        aria-label="Bình luận"
      >
        <MessageSquare className="h-5 w-5" />
      </button>
      <CommentPanel chapterId={chapterId} open={open} onClose={() => setOpen(false)} />
    </>
  )
}

const ONBOARDING_SLIDES = [
  { title: 'Tìm kiếm dễ dàng', desc: 'Khám phá hàng ngàn truyện theo thể loại yêu thích.' },
  { title: 'Đọc & đánh dấu', desc: 'Tiến độ đọc được lưu tự động trên mọi thiết bị.' },
  { title: 'Theo dõi truyện', desc: 'Nhận thông báo khi có chương mới từ truyện bạn theo dõi.' },
  { title: 'Thư viện cá nhân', desc: 'Quản lý truyện đang đọc, yêu thích và đã hoàn thành.' },
]

const GENRE_OPTIONS = [
  'Hành động',
  'Lãng mạn',
  'Hài hước',
  'Kinh dị',
  'Fantasy',
  'Slice of life',
  'Isekai',
  'Drama',
]

export function OnboardingSlides() {
  const [visible, setVisible] = useState(false)
  const [step, setStep] = useState(0)
  const [genres, setGenres] = useState<string[]>([])

  useEffect(() => {
    const seen = localStorage.getItem('dverse-onboarding-seen')
    const justLoggedIn = sessionStorage.getItem('dverse-just-logged-in')
    if (!seen || justLoggedIn === '1') {
      setVisible(true)
      if (justLoggedIn) sessionStorage.removeItem('dverse-just-logged-in')
    }
  }, [])

  const dismiss = () => {
    localStorage.setItem('dverse-onboarding-seen', '1')
    if (genres.length >= 3) {
      localStorage.setItem('dverse-favorite-genres', JSON.stringify(genres))
    }
    setVisible(false)
  }

  const toggleGenre = (g: string) => {
    setGenres((prev) =>
      prev.includes(g) ? prev.filter((x) => x !== g) : prev.length < 5 ? [...prev, g] : prev
    )
  }

  if (!visible) return null

  const isGenreStep = step === ONBOARDING_SLIDES.length
  const slide = ONBOARDING_SLIDES[step]

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/90 p-6 backdrop-blur-md">
      <div className="w-full max-w-sm rounded-2xl bg-card p-8 text-center ring-1 ring-border">
        {!isGenreStep ? (
          <>
            <p className="text-xs font-mono text-accent">
              {step + 1} / {ONBOARDING_SLIDES.length + 1}
            </p>
            <h2 className="mt-4 text-xl font-bold">{slide.title}</h2>
            <p className="mt-2 text-sm text-muted">{slide.desc}</p>
          </>
        ) : (
          <>
            <p className="text-xs font-mono text-accent">Cá nhân hóa</p>
            <h2 className="mt-4 text-xl font-bold">Chọn thể loại yêu thích</h2>
            <p className="mt-2 text-sm text-muted">Chọn ít nhất 3 thể loại (tối đa 5)</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {GENRE_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={cn(
                    'rounded-full px-3 py-1 text-xs transition-colors',
                    genres.includes(g)
                      ? 'bg-accent text-background'
                      : 'bg-background ring-1 ring-border text-muted'
                  )}
                >
                  {g}
                </button>
              ))}
            </div>
          </>
        )}
        <button
          type="button"
          onClick={() => {
            if (!isGenreStep) setStep((s) => s + 1)
            else dismiss()
          }}
          disabled={isGenreStep && genres.length < 3}
          className="mt-8 w-full rounded-full bg-accent py-2.5 text-sm font-medium text-background disabled:opacity-50"
        >
          {!isGenreStep
            ? step < ONBOARDING_SLIDES.length - 1
              ? 'Tiếp'
              : 'Tiếp theo'
            : 'Bắt đầu'}
        </button>
        <button type="button" onClick={dismiss} className="mt-3 text-xs text-muted hover:underline">
          Bỏ qua
        </button>
      </div>
    </div>
  )
}