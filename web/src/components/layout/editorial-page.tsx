import { PageTransition } from '@/lib/gsap/PageTransition'
import { READER_SHELL } from '@/lib/layout'
import { cn } from '@/lib/utils'

type EditorialSection = {
  heading?: string
  body: string
}

type EditorialPageProps = {
  eyebrow: string
  title: string
  intro?: string
  sections: EditorialSection[]
}

/** Layout editorial thống nhất cho trang legal/FAQ — theme-aware, không prose-invert. */
export function EditorialPage({ eyebrow, title, intro, sections }: EditorialPageProps) {
  return (
    <PageTransition className={cn(READER_SHELL, 'py-12')}>
      <header className="border-b border-border/50 pb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight">{title}</h1>
        {intro && (
          <p className="mt-4 max-w-[65ch] text-[0.9375rem] leading-relaxed text-muted">{intro}</p>
        )}
      </header>

      <div className="mt-10 space-y-10">
        {sections.map((section, i) => (
          <section key={i}>
            {section.heading && (
              <h2 className="flex items-baseline gap-3 text-lg font-semibold tracking-tight">
                <span className="font-mono text-xs tabular-nums text-muted">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {section.heading}
              </h2>
            )}
            <p className="mt-3 max-w-[65ch] text-[0.9375rem] leading-relaxed text-muted">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </PageTransition>
  )
}
