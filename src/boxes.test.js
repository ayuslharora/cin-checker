import { describe, expect, it } from 'vitest'
import { boxGroups, fullLength, typedValue } from './boxes.js'

describe('box layout', () => {
  it('shows 21 boxes in six groups for an empty or company number', () => {
    for (const value of ['', 'L', 'L17110MH']) {
      expect(boxGroups(value).map((g) => g.length)).toEqual([1, 5, 2, 4, 3, 6])
    }
  })

  it('switches to the partnership layout after two letters', () => {
    expect(boxGroups('AA').map((g) => g.length)).toEqual([3, 1, 4])
  })

  it('adds boxes for anything extra, with a limit', () => {
    expect(boxGroups('L17110MH1973PLC0197861').flat()).toHaveLength(22)
    expect(boxGroups('A'.repeat(5000)).flat()).toHaveLength(44)
  })

  it('knows when a number is fully typed', () => {
    expect(fullLength('L1')).toBe(21)
    expect(fullLength('AAB-1')).toBe(8)
  })
})

describe('typing', () => {
  it('makes letters capital and drops spaces', () => {
    expect(typedValue('l17 1')).toBe('L171')
  })

  it('ignores dashes typed in a company number', () => {
    expect(typedValue('L-17110')).toBe('L17110')
    expect(typedValue('L-')).toBe('L')
    expect(typedValue('LAB-')).toBe('LAB-')
  })

  it('adds the partnership hyphen', () => {
    expect(typedValue('aab1')).toBe('AAB-1')
    expect(typedValue('AAB')).toBe('AAB')
  })
})
