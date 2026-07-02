import { useEffect, useRef } from 'react'
import { animateEntrance } from './presets'

export function useGsapEntrance<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    animateEntrance(ref.current)
  }, [])
  return ref
}
