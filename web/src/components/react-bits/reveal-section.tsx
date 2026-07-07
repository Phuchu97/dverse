'use client'

import { AnimatedContent } from '@/components/react-bits/animated-content'
import { cn } from '@/lib/utils'

type RevealSectionProps = React.HTMLAttributes<HTMLDivElement> & {
  children: React.ReactNode
  delay?: number
  distance?: number
}

/** Scroll reveal với preset nhẹ phù hợp layout DVERSE. */
export function RevealSection({
  children,
  className,
  delay = 0,
  distance = 28,
  ...props
}: RevealSectionProps) {
  return (
    <AnimatedContent
      className={cn(className)}
      distance={distance}
      duration={0.55}
      ease="power2.out"
      threshold={0.12}
      delay={delay}
      initialOpacity={0}
      animateOpacity
      {...props}
    >
      {children}
    </AnimatedContent>
  )
}
