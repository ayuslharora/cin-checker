// All checking rules for CINs (companies) and LLPINs (Limited Liability Partnerships).
// This only checks the format. It cannot tell whether the entity exists.
// There is no official published list of the codes, so an unknown state code or
// company type is a warning, not an error.

import { industryMeaning } from './industries.js'

export const MAX_ITEMS = 1000
const CIN_LENGTH = 21
const EARLIEST_YEAR = 1850

export const STATES = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh', CG: 'Chhattisgarh',
  DN: 'Dadra and Nagar Haveli', DD: 'Daman and Diu', DL: 'Delhi', DC: 'Delhi',
  GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala',
  LA: 'Ladakh', LH: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
  MH: 'Maharashtra', PN: 'Maharashtra (Pune)', MR: 'Maharashtra (Mumbai)',
  ME: 'Maharashtra (Nagpur)', MN: 'Manipur', ML: 'Meghalaya', MZ: 'Mizoram',
  NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha', PY: 'Puducherry', PB: 'Punjab',
  RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TZ: 'Tamil Nadu (Coimbatore)',
  TG: 'Telangana', TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh',
  UW: 'Uttar Pradesh', UR: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal',
  WR: 'West Bengal',
}

export const COMPANY_TYPES = {
  PTC: 'Private limited company',
  PLC: 'Public limited company',
  OPC: 'One person company',
  NPL: 'Not-for-profit company (Section 8)',
  FTC: 'Private company, subsidiary of a foreign company',
  FLC: 'Public company (financial lease)',
  GOI: 'Central government company',
  SGC: 'State government company',
  ULL: 'Public company with unlimited liability',
  ULT: 'Private company with unlimited liability',
  GAP: 'Public company limited by guarantee',
  GAT: 'Private company limited by guarantee',
}

const SEGMENTS = [
  { key: 'listing', label: 'Listing', start: 0, end: 1, type: 'letter' },
  { key: 'industry', label: 'Industry code', start: 1, end: 6, type: 'digit' },
  { key: 'state', label: 'State', start: 6, end: 8, type: 'letter' },
  { key: 'year', label: 'Year', start: 8, end: 12, type: 'digit' },
  { key: 'type', label: 'Company type', start: 12, end: 15, type: 'letter' },
  { key: 'number', label: 'Registration number', start: 15, end: 21, type: 'digit' },
]

const FULL_CIN = /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/
const LOOKS_LIKE_DIGIT = { O: 'zero', Q: 'zero', I: 'one', L: 'one', Z: 'two', S: 'five', B: 'eight' }
const LOOKS_LIKE_LETTER = { 0: 'O', 1: 'I', 5: 'S', 8: 'B' }

// What to say beside a part that has these problems.
const whatIsWrong = (problems) => `Wrong: ${problems.map((p) => p.message).join('\n')}`

const problem = (message, start = null, end = null) => ({ message, start, end })

function wrongCharacter(char, position, wanted) {
  const isRight = wanted === 'digit' ? /\d/ : /[A-Z]/
  if (isRight.test(char)) return null
  let found = `“${char}”`
  let hint = ''
  if (/\d/.test(char)) {
    found = `the digit ${char}`
    if (LOOKS_LIKE_LETTER[char]) hint = ` Did you mean the letter ${LOOKS_LIKE_LETTER[char]}?`
  } else if (/[A-Z]/.test(char)) {
    found = `the letter ${char}`
    if (LOOKS_LIKE_DIGIT[char]) hint = ` Did you mean ${LOOKS_LIKE_DIGIT[char]}?`
  }
  return problem(
    `Character ${position + 1} should be a ${wanted}, but it is ${found}.${hint}`,
    position,
    position + 1,
  )
}

// Removes what people often paste along with a number.
function tidy(raw) {
  const trimmed = raw.trim()
  const unwrapped = trimmed
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/^(?:\d{1,4}[.)]\s+|[•*\-–]\s+)/, '')
    .replace(/^["'“”‘’]+|["'“”‘’.:]+$/g, '')
  let value = unwrapped.replace(/\s+/g, '').replace(/[‐‑‒–—−]/g, '-').toUpperCase()
  // A company number copied with dashes between its parts.
  if (/^[LU]-?\d/.test(value)) value = value.replaceAll('-', '')
  const notes = []
  if (value !== trimmed) {
    notes.push('We tidied this first (spaces, small letters or extra marks).')
  }
  return { value, notes }
}

function result(fields) {
  return {
    kind: 'unknown', errors: [], warnings: [], parts: [], summary: null, missing: null,
    ...fields,
  }
}

function checkCompany(value, currentYear) {
  if (value.length !== CIN_LENGTH) {
    const errors = []
    const count = value.length / CIN_LENGTH
    const chunks = value.match(/.{21}/g) ?? []
    if (Number.isInteger(count) && count > 1 && chunks.every((c) => FULL_CIN.test(c))) {
      errors.push(problem(`These are ${count} numbers joined together. Put each on its own line.`))
    } else {
      const fix = value.length < CIN_LENGTH ? 'Something is missing.' : 'There is something extra.'
      errors.push(problem(`This has ${value.length} characters, but a CIN needs ${CIN_LENGTH}. ${fix}`))
    }
    return { errors, warnings: [], parts: [] }
  }

  const errors = []
  const warnings = []
  const parts = SEGMENTS.map(({ key, label, start, end, type }) => {
    const text = value.slice(start, end)
    const part = { key, label, text, start, end, status: 'ok', meaning: null }
    const bad = [...text].map((c, i) => wrongCharacter(c, start + i, type)).filter(Boolean)
    const fail = (p) => {
      errors.push(p)
      part.status = 'bad'
    }
    const warn = (message) => {
      warnings.push(problem(message, start, end))
      part.status = 'warn'
    }

    if (key === 'listing') {
      if (text === 'L') part.meaning = 'Listed on a stock exchange'
      else if (text === 'U') part.meaning = 'Not listed on a stock exchange'
      else fail(problem(`Character 1 should be L or U, but it is “${text}”.`, 0, 1))
    } else if (bad.length) {
      bad.forEach(fail)
    } else if (key === 'state') {
      part.meaning = STATES[text] ?? 'Not recognised'
      if (text === 'UA') {
        part.meaning = 'Possibly Uttarakhand'
        warn('We have not seen UA in a CIN. Uttarakhand uses UR or UT. Please check it.')
      } else if (!STATES[text]) {
        warn(`We don't recognise the state code ${text}. Our list may be incomplete, so please check it.`)
      }
    } else if (key === 'year') {
      const year = Number(text)
      if (year < EARLIEST_YEAR || year > currentYear) {
        fail(problem(`Year ${text} is not possible. It should be from ${EARLIEST_YEAR} to ${currentYear}.`, start, end))
      } else {
        part.meaning = `Formed in ${text}`
      }
    } else if (key === 'type') {
      part.meaning = COMPANY_TYPES[text] ?? 'Not recognised'
      if (!COMPANY_TYPES[text]) {
        warn(`We don't recognise the company type ${text}. Our list may be incomplete, so please check it.`)
      }
    } else if (key === 'industry') {
      part.meaning = industryMeaning(text)
    } else if (key === 'number') {
      if (text === '000000') {
        fail(problem('The registration number (last 6 digits) cannot be 000000.', start, end))
      } else {
        part.meaning = 'Number given by the Registrar of Companies'
      }
    }
    if (part.status === 'bad') {
      part.meaning = whatIsWrong(errors.filter((e) => e.start >= start && e.start < end))
    }
    return part
  })

  let summary = null
  if (!errors.length) {
    const part = (key) => parts.find((p) => p.key === key)
    const listed = part('listing').text === 'L' ? 'Listed' : 'Unlisted'
    const state = STATES[part('state').text]
    const where = state ? `in ${state}` : 'in a state we do not recognise,'
    const type = COMPANY_TYPES[part('type').text] ?? 'not recognised'
    summary = `${listed} company, registered ${where} in ${part('year').text}. Type: ${type}.`
  }
  return { errors, warnings, parts, summary }
}

function checkPartnership(value) {
  const errors = []
  const [letters, digits, ...rest] = value.split('-')

  if (/^[A-Z]{3}\d{4}$/.test(value)) {
    errors.push(problem(`Add a hyphen after the third letter: ${value.slice(0, 3)}-${value.slice(3)}`))
  } else if (digits === undefined || rest.length) {
    errors.push(problem('An LLPIN has one hyphen between 3 letters and 4 digits, like AAB-1234.'))
  } else {
    if (letters.length !== 3) errors.push(problem('An LLPIN needs 3 letters before the hyphen.'))
    if (digits.length !== 4) errors.push(problem('An LLPIN needs 4 digits after the hyphen.'))
    if (!errors.length) {
      errors.push(
        ...[...value]
          .map((c, i) => (i === 3 ? null : wrongCharacter(c, i, i < 3 ? 'letter' : 'digit')))
          .filter(Boolean),
      )
    }
  }

  const part = (key, label, start, end, meaning) => {
    const wrong = errors.filter((e) => e.start !== null && e.start >= start && e.start < end)
    return {
      key, label, start, end,
      text: value.slice(start, end),
      status: wrong.length ? 'bad' : 'ok',
      meaning: wrong.length ? whatIsWrong(wrong) : meaning,
    }
  }
  const shaped = /^[A-Z0-9]{3}-[A-Z0-9]{4}$/.test(value)

  return {
    errors,
    parts: shaped
      ? [
          part('letters', 'Series letters', 0, 3, 'Letters of the series this number belongs to'),
          part('hyphen', 'Hyphen', 3, 4, 'Separator'),
          part('digits', 'Number', 4, 8, 'Number within that series'),
        ]
      : [],
    summary: errors.length ? null : 'A Limited Liability Partnership (LLP).',
    missing: errors.length
      ? null
      : 'An LLPIN does not include listing status, state, year of incorporation or company type.',
  }
}

export function checkNumber(raw, currentYear = new Date().getFullYear()) {
  const { value, notes } = tidy(raw)
  const shorten = (text) => (text.length > 60 ? `${text.slice(0, 57)}…` : text)

  let found
  if (/^F\d{5}$/.test(value)) {
    found = result({
      errors: [problem('This looks like a foreign company registration number. This page checks only CINs and LLPINs.')],
    })
  } else if (/^[A-Z]{2,4}[-_./]?[0-9OIL]{3,5}$/.test(value) && /\d/.test(value)) {
    found = result({ kind: 'llp', ...checkPartnership(value) })
  } else if (/^[LU]\d/.test(value) || (value.length >= 15 && /\d{4}/.test(value))) {
    found = result({ kind: 'company', ...checkCompany(value, currentYear) })
  } else {
    found = result({
      errors: [problem('This does not look like a CIN (21 characters) or an LLPIN (like AAB-1234).')],
    })
  }

  const status = found.errors.length ? 'invalid' : found.warnings.length ? 'warning' : 'valid'
  return { ...found, status, notes, value: shorten(value), input: shorten(raw.trim()), key: value }
}

// Splits pasted text into numbers, remembering which line each came from.
export function splitList(text) {
  return text.split(/\r\n|\r|\n/).flatMap((lineText, index) =>
    lineText
      .split(/[,;\t]/)
      .filter((piece) => piece.trim())
      .map((piece) => ({ piece, line: index + 1 })),
  )
}

export function checkList(text, currentYear = new Date().getFullYear()) {
  const items = splitList(text)

  const firstSeen = new Map()
  const results = items.slice(0, MAX_ITEMS).map(({ piece, line }, id) => {
    const checked = checkNumber(piece, currentYear)
    const repeatOf = firstSeen.get(checked.key) ?? null
    if (repeatOf === null) firstSeen.set(checked.key, line)
    return { ...checked, id, line, repeatOf }
  })

  return { results, skipped: Math.max(0, items.length - MAX_ITEMS) }
}
