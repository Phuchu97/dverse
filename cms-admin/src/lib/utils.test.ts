import { describe, expect, it } from 'vitest'
import { getPageNumbers } from './utils'

describe('getPageNumbers', () => {
  it('returns all pages when total is at most 5', () => {
    expect(getPageNumbers(1, 3)).toEqual([1, 2, 3])
    expect(getPageNumbers(3, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('shows ellipsis near the beginning', () => {
    expect(getPageNumbers(1, 10)).toEqual([1, 2, 3, '...', 10])
    expect(getPageNumbers(3, 10)).toEqual([1, 2, 3, 4, '...', 10])
    expect(getPageNumbers(1, 99)).toEqual([1, 2, 3, '...', 99])
    expect(getPageNumbers(3, 99)).toEqual([1, 2, 3, 4, '...', 99])
  })

  it('shows ellipsis near the end', () => {
    expect(getPageNumbers(10, 10)).toEqual([1, '...', 8, 9, 10])
    expect(getPageNumbers(9, 10)).toEqual([1, '...', 8, 9, 10])
    expect(getPageNumbers(97, 99)).toEqual([1, '...', 96, 97, 98, 99])
    expect(getPageNumbers(98, 99)).toEqual([1, '...', 97, 98, 99])
  })

  it('shows a three-page window in the middle', () => {
    expect(getPageNumbers(5, 10)).toEqual([1, '...', 4, 5, 6, '...', 10])
    expect(getPageNumbers(9, 99)).toEqual([1, '...', 8, 9, 10, '...', 99])
  })

  it('handles current page greater than total pages', () => {
    expect(getPageNumbers(6, 5)).toEqual([1, 2, 3, 4, 5])
    expect(getPageNumbers(11, 10)).toEqual([1, '...', 8, 9, 10])
  })
})
