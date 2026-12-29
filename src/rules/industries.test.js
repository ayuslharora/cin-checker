import { describe, expect, it } from 'vitest'
import { INDUSTRIES_2004, INDUSTRIES_2008, industryMeaning } from './industries.js'

describe('industry lookup', () => {
  it('maps the first two digits in each list', () => {
    expect(INDUSTRIES_2004['17']).toBe('Textiles')
    expect(INDUSTRIES_2008['17']).toBe('Paper and paper products')
    expect(Object.keys(INDUSTRIES_2004)).toHaveLength(62)
    expect(Object.keys(INDUSTRIES_2008)).toHaveLength(88)
  })

  it('gives the industry by both standards', () => {
    expect(industryMeaning('17110')).toBe(
      'Old standard (2004): Textiles\nNew standard (2008): Paper and paper products',
    )
  })

  it('gives one line when both standards agree', () => {
    expect(industryMeaning('02000')).toBe('Forestry and logging (old and new standards)')
  })

  it('says when one standard does not use the code', () => {
    expect(industryMeaning('03000')).toBe(
      'Old standard (2004): not used\nNew standard (2008): Fishing and aquaculture',
    )
  })

  it('says when neither standard has it', () => {
    expect(industryMeaning('00000')).toBe('Not in the old or new industry standard')
  })
})
