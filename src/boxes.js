// How a number is laid out in one-character boxes.
const COMPANY = [1, 5, 2, 4, 3, 6]
const PARTNERSHIP = [3, 1, 4]
const MOST_BOXES = 44

const isPartnership = (value) => /^[A-Z]{2}/.test(value) && value.length <= 9
const layout = (value) => (isPartnership(value) ? PARTNERSHIP : COMPANY)

export const fullLength = (value) => layout(value).reduce((a, b) => a + b)

// Groups of box positions, for example [[0], [1, 2, 3, 4, 5], ...]
export function boxGroups(value) {
  let next = 0
  const range = (size) => Array.from({ length: size }, () => next++)
  const groups = layout(value).map(range)
  const extra = Math.min(value.length, MOST_BOXES) - next
  if (extra > 0) groups.push(range(extra))
  return groups
}

export function typedValue(text) {
  let value = text.replace(/\s+/g, '').toUpperCase()
  // The dashes between company number parts are drawn for you.
  if (/^[LU](-|\d|$)/.test(value)) value = value.replaceAll('-', '')
  return /^[A-Z]{3}\d{1,4}$/.test(value) ? `${value.slice(0, 3)}-${value.slice(3)}` : value
}
