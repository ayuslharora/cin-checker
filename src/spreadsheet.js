import { INDUSTRIES_2004, INDUSTRIES_2008 } from './rules/industries.js'

const RESULT = { valid: 'Correct format', warning: 'Please check', invalid: 'Not valid' }
const HEADINGS = [
  'Line', 'Number', 'Result', 'Notes', 'Entity', 'Listing', 'State', 'Year of incorporation',
  'Company type', 'Industry (2004 standard)', 'Industry (2008 standard)',
]
const DETAILS = 7

function details({ kind, status, parts }) {
  if (status === 'invalid') return Array(DETAILS).fill('')
  if (kind === 'llp') {
    return ['Limited Liability Partnership', ...Array(DETAILS - 1).fill('Not in an LLPIN')]
  }
  const part = (key) => parts.find((p) => p.key === key)
  const industry = part('industry').text.slice(0, 2)
  return [
    'Company',
    part('listing').text === 'L' ? 'Listed' : 'Unlisted',
    part('state').meaning,
    part('year').text,
    part('type').meaning,
    INDUSTRIES_2004[industry] ?? 'Not used',
    INDUSTRIES_2008[industry] ?? 'Not used',
  ]
}

function cell(value) {
  let text = String(value)
  // Spreadsheets run text that starts like a formula, so mark it as plain text.
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

export function toCsv(items) {
  const rows = items.map(({ line, result, repeatOf }) => {
    const notes = [...result.errors, ...result.warnings].map((p) => p.message)
    if (repeatOf !== null) notes.push(`Repeated: same as line ${repeatOf}.`)
    return [line, result.value, RESULT[result.status], notes.join(' '), ...details(result)]
  })
  // The first character tells Excel that the file is UTF-8.
  return `\uFEFF${[HEADINGS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`
}

export function downloadCsv(items) {
  const now = new Date()
  const two = (n) => String(n).padStart(2, '0')
  const date = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
  const url = URL.createObjectURL(new Blob([toCsv(items)], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `cin-check-${date}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
