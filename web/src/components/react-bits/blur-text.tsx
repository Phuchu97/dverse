'use client'

import { motion, type Easing, type Transition } from 'motion/react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { cn } from '@/lib/utils'

type BlurTextTag = 'p' | 'h1' | 'h2' | 'h3' | 'span' | 'div'

type BlurTextProps = {
  text?: string
  delay?: number
  className?: string
  id?: string
  as?: BlurTextTag
  animateBy?: 'words' | 'letters'
  direction?: 'top' | 'bottom'
  threshold?: number
  rootMargin?: string
  animationFrom?: Record<string, string | number>
  animationTo?: Array<Record<string, string | number>>
  easing?: Easing | Easing[]
  onAnimationComplete?: () => void
  stepDuration?: number
}

const buildKeyframes = (
  from: Record<string, string | number>,
  steps: Array<Record<string, string | number>>
): Record<string, Array<string | number>> => {
  const keys = new Set<string>([...Object.keys(from), ...steps.flatMap((s) => Object.keys(s))])
  const keyframes: Record<string, Array<string | number>> = {}
  keys.forEach((k) => {
    keyframes[k] = [from[k], ...steps.map((s) => s[k])]
  })
  return keyframes
}

export function BlurText({
  text = '',
  delay = 200,
  className = '',
  id,
  as: Tag = 'p',
  animateBy = 'words',
  direction = 'top',
  threshold = 0.1,
  rootMargin = '0px',
  animationFrom,
  animationTo,
  easing = (t: number) => t,
  onAnimationComplete,
  stepDuration = 0.35,
}: BlurTextProps) {
  const reducedMotion = usePrefersReducedMotion()
  const elements = animateBy === 'words' ? text.split(' ') : text.split('')
  const [inView, setInView] = useState(reducedMotion)
  const observerRef = useRef<IntersectionObserver | null>(null)

  const containerRef = useCallback(
    (node: HTMLElement | null) => {
      observerRef.current?.disconnect()
      observerRef.current = null
      if (reducedMotion || !node) return

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setInView(true)
            observer.disconnect()
          }
        },
        { threshold, rootMargin }
      )
      observer.observe(node)
      observerRef.current = observer
    },
    [reducedMotion, threshold, rootMargin]
  )

  const defaultFrom = useMemo(
    () =>
      direction === 'top'
        ? { filter: 'blur(10px)', opacity: 0, y: -50 }
        : { filter: 'blur(10px)', opacity: 0, y: 50 },
    [direction]
  )

  const defaultTo = useMemo(
    () => [
      {
        filter: 'blur(5px)',
        opacity: 0.5,
        y: direction === 'top' ? 5 : -5,
      },
      { filter: 'blur(0px)', opacity: 1, y: 0 },
    ],
    [direction]
  )

  const fromSnapshot = animationFrom ?? defaultFrom
  const toSnapshots = animationTo ?? defaultTo
  const stepCount = toSnapshots.length + 1
  const totalDuration = stepDuration * (stepCount - 1)
  const times = Array.from({ length: stepCount }, (_, i) => (stepCount === 1 ? 0 : i / (stepCount - 1)))

  if (reducedMotion) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    )
  }

  const animatedContent = elements.map((segment, index) => {
    const animateKeyframes = buildKeyframes(fromSnapshot, toSnapshots)
    const spanTransition: Transition = {
      duration: totalDuration,
      times,
      delay: (index * delay) / 1000,
      ease: easing,
    }

    return (
      <motion.span
        key={index}
        initial={fromSnapshot}
        animate={inView ? animateKeyframes : fromSnapshot}
        transition={spanTransition}
        onAnimationComplete={index === elements.length - 1 ? onAnimationComplete : undefined}
        style={{
          display: 'inline-block',
          willChange: 'transform, filter, opacity',
        }}
      >
        {segment === ' ' ? '\u00A0' : segment}
        {animateBy === 'words' && index < elements.length - 1 && '\u00A0'}
      </motion.span>
    )
  })

  const sharedProps = {
    ref: containerRef,
    id,
    className: cn('blur-text flex flex-wrap', Tag === 'span' && 'inline-flex', className),
  }

  switch (Tag) {
    case 'h1':
      return <h1 {...sharedProps}>{animatedContent}</h1>
    case 'h2':
      return <h2 {...sharedProps}>{animatedContent}</h2>
    case 'h3':
      return <h3 {...sharedProps}>{animatedContent}</h3>
    case 'span':
      return <span {...sharedProps}>{animatedContent}</span>
    case 'div':
      return <div {...sharedProps}>{animatedContent}</div>
    default:
      return <p {...sharedProps}>{animatedContent}</p>
  }
}
