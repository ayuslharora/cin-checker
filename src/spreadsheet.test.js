import { describe, expect, it } from 'vitest'
import { checkNumber } from './rules/cin.js'
import { toCsv } from './spreadsheet.js'

const item = (text, line = 1, repeatOf = null) => ({ line, repeatOf, result: checkNumber(text, 2026) })
const rows = (...items) => toCsv(items).replace('\uFEFF', '').trimEnd().split('\r\n')

describe('spreadsheet download', () => {
  it('has a heading row and one row per number', () => {
    const [head, row] = rows(item('L17110MH1973PLC019786'))
    expect(head).toBe(
      'Line,Number,Result,Notes,Entity,Listing,State,Year of incorporation,Company type,Industry (2004 standard),Industry (2008 standard)',
    )
    expect(row).toBe(
      '1,L17110MH1973PLC019786,Correct format,,Company,Listed,Maharashtra,1973,Public limited company,Textiles,Paper and paper products',
    )
  })

  it('says what is wrong and leaves the details empty', () => {
    const [, row] = rows(item('U74999DL2O18PTC123456', 3))
    expect(row).toMatch(/^3,U74999DL2O18PTC123456,Not valid,"Character 10 should be a digit, but .*",,,,,,,$/)
  })

  it('includes warnings and repeats in the notes', () => {
    const [, row] = rows(item('U01100TN2020XYZ654321', 4, 2))
    expect(row).toMatch(/Please check/)
    expect(row).toMatch(/company type XYZ.*Repeated: same as line 2/)
  })

  it('says what a partnership number does not carry', () => {
    const [, row] = rows(item('AAB-1234'))
    expect(row).toContain('Limited Liability Partnership,Not in an LLPIN,Not in an LLPIN')
  })

  it('does not let pasted text run as a spreadsheet formula', () => {
    const [, row] = rows(item('=SUM(A1)'))
    expect(row).toContain(",'=SUM(A1),")
  })

  it('doubles quotes inside a value', () => {
    expect(rows(item('a"b'))[1]).toContain('"A""B"')
  })
})
