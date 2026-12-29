import { describe, expect, it } from 'vitest'
import { checkList, checkNumber, MAX_ITEMS } from './cin.js'

const YEAR = 2026
const check = (s) => checkNumber(s, YEAR)
const messages = (list) => list.map((p) => p.message).join(' | ')
const meanings = (r) => Object.fromEntries(r.parts.map((p) => [p.key, p.meaning]))
const GOOD = 'L17110MH1973PLC019786'
const withAt = (start, text) => GOOD.slice(0, start) + text + GOOD.slice(start + text.length)

describe('a correct company number', () => {
  it('is valid and decoded', () => {
    const r = check(GOOD)
    expect(r.status).toBe('valid')
    expect(r.kind).toBe('company')
    expect(r.summary).toBe('Listed company, registered in Maharashtra in 1973. Type: Public limited company.')
    expect(meanings(r)).toMatchObject({
      listing: 'Listed on a stock exchange',
      state: 'Maharashtra',
      year: 'Formed in 1973',
      type: 'Public limited company',
    })
  })

  it('reads U as unlisted', () => {
    expect(meanings(check('U72200KA2015PTC079563')).listing).toBe('Not listed on a stock exchange')
  })

  it('accepts small letters and stray spaces, and says it tidied them', () => {
    const r = check('  l17110 mh1973plc019786 ')
    expect(r.status).toBe('valid')
    expect(r.value).toBe(GOOD)
    expect(r.notes.length).toBeGreaterThan(0)
  })

  it('accepts a number written with dashes between its parts', () => {
    expect(check('L-17110-MH-1973-PLC-019786').value).toBe(GOOD)
  })

  it('splits into six parts that join back to the number', () => {
    const r = check(GOOD)
    expect(r.parts.map((p) => p.text)).toEqual(['L', '17110', 'MH', '1973', 'PLC', '019786'])
  })
})

describe('wrong company numbers', () => {
  it.each([
    [withAt(0, 'X'), /Character 1 should be L or U/],
    [withAt(3, 'O'), /Character 4 should be a digit.*letter O.*zero/],
    [withAt(6, '4'), /Character 7 should be a letter.*digit 4/],
    [withAt(8, '1800'), /Year 1800/],
    [withAt(8, '2027'), /Year 2027/],
    [withAt(12, 'P1C'), /Character 14 should be a letter/],
    [withAt(15, '000000'), /cannot be 000000/],
    [withAt(20, '*'), /Character 21 should be a digit.*\*/],
    [GOOD.slice(0, 20), /20 characters.*needs 21/],
    [GOOD + '1', /22 characters.*needs 21/],
    [GOOD + GOOD, /2 numbers/],
    [GOOD + ' ' + GOOD, /2 numbers/],
  ])('%s', (input, expected) => {
    const r = check(input)
    expect(r.status).toBe('invalid')
    expect(messages(r.errors)).toMatch(expected)
  })

  it('points at the wrong character', () => {
    expect(check(withAt(3, 'O')).errors[0]).toMatchObject({ start: 3, end: 4 })
  })

  it('reports every wrong part, not only the first', () => {
    expect(check('X17110MH19O3PLC019786').errors).toHaveLength(2)
  })
})

describe('every part explains itself', () => {
  it('gives each part of a number a meaning, even when one part is wrong', () => {
    const r = check(withAt(8, '1800'))
    expect(r.parts.every((p) => p.meaning)).toBe(true)
    expect(meanings(r).year).toMatch(/wrong/i)
    expect(meanings(r).state).toBe('Maharashtra')
    expect(r.summary).toBeNull()
  })
})

describe('a wrong part says exactly what is wrong in it', () => {
  it('in a company number', () => {
    const m = meanings(check('X17110MH19O3PLC000000'))
    expect(m.listing).toBe('Wrong: Character 1 should be L or U, but it is “X”.')
    expect(m.year).toBe('Wrong: Character 11 should be a digit, but it is the letter O. Did you mean zero?')
    expect(m.number).toMatch(/^Wrong: .*cannot be 000000/)
  })

  it('lists every wrong character in the part', () => {
    expect(meanings(check(withAt(8, '19OO'))).year.split('\n')).toHaveLength(2)
  })

  it('in a partnership number', () => {
    expect(meanings(check('AAB-12O4')).digits).toMatch(/^Wrong: Character 7 .*letter O/)
  })
})

describe('warnings', () => {
  it('unknown company type is a warning', () => {
    const r = check(withAt(12, 'XYZ'))
    expect(r.status).toBe('warning')
    expect(r.errors).toHaveLength(0)
    expect(messages(r.warnings)).toMatch(/company type XYZ/)
  })

  it('unknown state code is a warning', () => {
    const r = check(withAt(6, 'ZZ'))
    expect(r.status).toBe('warning')
    expect(messages(r.warnings)).toMatch(/state code ZZ/)
  })

  it('UA is a warning that names the usual codes', () => {
    expect(messages(check(withAt(6, 'UA')).warnings)).toMatch(/UR or UT/)
  })

  it.each(['UR', 'UT', 'OR', 'OD', 'CT', 'CG', 'TG', 'TS', 'LA', 'LH', 'PN', 'TZ', 'DC', 'MR', 'ME', 'UW', 'WR'])(
    'accepts state code %s',
    (code) => expect(check(withAt(6, code)).status).toBe('valid'),
  )
})

describe('partnership numbers', () => {
  it('is valid and says what it does not carry', () => {
    const r = check('aab-1234')
    expect(r.status).toBe('valid')
    expect(r.kind).toBe('llp')
    expect(r.summary).toBe('A Limited Liability Partnership (LLP).')
    expect(r.parts.map((p) => p.text)).toEqual(['AAB', '-', '1234'])
    expect(r.missing).toMatch(/does not include/)
  })

  it.each([
    ['AAB1234', /hyphen.*AAB-1234/],
    ['AAB-123', /4 digits/],
    ['AB-1234', /3 letters/],
    ['AAB-12O4', /letter O.*zero/],
    ['AAB_1234', /hyphen/],
  ])('%s is invalid', (input, expected) => {
    const r = check(input)
    expect(r.status).toBe('invalid')
    expect(messages(r.errors)).toMatch(expected)
  })
})

describe('things that are neither', () => {
  it.each(['hello', 'Reliance Industries Limited', '12345', '---'])('%s', (input) => {
    const r = check(input)
    expect(r.status).toBe('invalid')
    expect(r.kind).toBe('unknown')
    expect(messages(r.errors)).toMatch(/not look like/)
  })

  it('names a foreign company registration number', () => {
    expect(messages(check('F01234').errors)).toMatch(/foreign company/)
  })
})

describe('a whole list', () => {
  it('returns nothing for empty input', () => {
    expect(checkList('  \n\n ', YEAR)).toMatchObject({ results: [], skipped: 0 })
  })

  it('splits on new lines, commas, semicolons and tabs, keeping line numbers', () => {
    const { results } = checkList(`${GOOD}\n\nAAB-1234, AAC-0001;\tbad`, YEAR)
    expect(results.map((r) => r.line)).toEqual([1, 3, 3, 3])
  })

  it('ignores list numbering, bullets and quotes', () => {
    const { results } = checkList(`1. ${GOOD}\n2) "AAB-1234"\n• AAC-0001`, YEAR)
    expect(results.map((r) => r.status)).toEqual(['valid', 'valid', 'valid'])
  })

  it('flags repeats with the first line', () => {
    const { results } = checkList(`${GOOD}\n${GOOD.toLowerCase()}`, YEAR)
    expect(results[0].repeatOf).toBeNull()
    expect(results[1].repeatOf).toBe(1)
  })

  it('stops at the limit and counts what was left out', () => {
    const { results, skipped } = checkList(Array(MAX_ITEMS + 5).fill(GOOD).join('\n'), YEAR)
    expect(results).toHaveLength(MAX_ITEMS)
    expect(skipped).toBe(5)
  })

  it('shortens a huge single item', () => {
    const [r] = checkList('A'.repeat(100000), YEAR).results
    expect(r.input.length).toBeLessThan(80)
    expect(r.parts).toEqual([])
  })
})
