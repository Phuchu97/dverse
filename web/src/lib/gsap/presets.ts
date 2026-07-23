import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

let scrollTriggerRegistered = false

function ensureScrollTrigger() {
  if (typeof window === 'undefined' || scrollTriggerRegistered) return
  gsap.registerPlugin(ScrollTrigger)
  scrollTriggerRegistered = true
}

export const fadeInUp = {
  from: { opacity: 0, y: 20 },
  to: { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function animateEntrance(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return
  gsap.fromTo(el, fadeInUp.from, fadeInUp.to)
}

export function staggerSections(container: HTMLElement | null) {
  if (!container || prefersReducedMotion()) return
  ensureScrollTrigger()
  const sections = container.querySelectorAll('[data-stagger-section]')
  if (!sections.length) return
  gsap.fromTo(
    sections,
    { opacity: 0, y: 24 },
    {
      opacity: 1,
      y: 0,
      duration: 0.45,
      stagger: 0.08,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: container,
        start: 'top 85%',
        once: true,
      },
    }
  )
}
