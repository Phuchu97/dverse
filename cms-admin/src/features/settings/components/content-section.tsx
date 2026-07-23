import { Separator } from '@/components/ui/separator'
import { CmsPageHeader } from '@/components/cms/cms-page-header'

type ContentSectionProps = {
  title: string
  desc: string
  children: React.JSX.Element
}

export function ContentSection({ title, desc, children }: ContentSectionProps) {
  return (
    <div className='flex flex-1 flex-col'>
      <CmsPageHeader title={title} description={desc} />
      <Separator className='my-4 lg:my-6' />
      <div className='faded-bottom h-full w-full overflow-y-auto scroll-smooth pe-4 pb-12'>
        <div className='-mx-1 px-1.5 lg:max-w-2xl'>{children}</div>
      </div>
    </div>
  )
}
