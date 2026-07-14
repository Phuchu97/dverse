import { gsap } from 'gsap'

export const fadeInUp = {
  from: { opacity: 0, y: 20 },
  to: { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' },
}

export const scaleIn = {
  from: { opacity: 0, scale: 0.95 },
  to: { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' },
}

export function staggerTableRows(container: HTMLElement | null) {
  if (!container) return
  const rows = container.querySelectorAll('[data-stagger-rows] tbody tr')
  if (!rows.length) return
  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  if (prefersReduced) return
  gsap.fromTo(
    rows,
    { opacity: 0, y: 8 },
    { opacity: 1, y: 0, duration: 0.35, stagger: 0.03, ease: 'power2.out' }
  )
}

export function animateEntrance(el: HTMLElement | null) {
  if (!el) return
  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  if (prefersReduced) return
  gsap.fromTo(el, fadeInUp.from, fadeInUp.to)
  staggerTableRows(el)
}
