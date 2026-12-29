import { useCallback, useState } from 'react'
import { boxGroups, fullLength } from './boxes.js'
import Guide from './Guide.jsx'
import NumberRow from './NumberRow.jsx'
import { checkNumber, MAX_ITEMS, splitList } from './rules/cin.js'
import { downloadCsv } from './spreadsheet.js'

// Sample numbers that show each kind of result.
const EXAMPLE = [
  'L17110MH1973PLC019786',
  'u72200ka2015ptc079563',
  'U74999DL2O18PTC123456',
  'U01100TN2020XYZ654321',
  'AAB-1234',
  'AAC5678',
].join('\n')

let lastId = 0
const newRow = (text, line) => ({ id: ++lastId, text, line })

// The list always ends with one empty row, ready for the next number.
function withBlank(rows) {
  const last = rows[rows.length - 1]
  if (last && !last.text) return rows
  if (rows.length >= MAX_ITEMS) return rows
  return [...rows, newRow('', last ? last.line + 1 : 1)]
}

const checked = new WeakMap()
function check(row) {
  if (!row.text) return null
  if (!checked.has(row)) checked.set(row, checkNumber(row.text))
  return checked.get(row)
}

// Decoration only: rows of number boxes behind the title.
function Pattern() {
  return (
    <div className="pattern" aria-hidden="true">
      {[0, 1, 2, 3].map((row) => (
        <div key={row}>
          {boxGroups('').map((group) => (
            <span key={group[0]}>{group.map((at) => <i key={at} />)}</span>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function App() {
  const [rows, setRows] = useState(() => withBlank([]))
  const [skipped, setSkipped] = useState(0)
  const [focusedId, setFocusedId] = useState(null)
  const [problemsOnly, setProblemsOnly] = useState(false)

  const firstSeen = new Map()
  const items = rows.map((row) => {
    const result = check(row)
    let repeatOf = null
    if (result) {
      repeatOf = firstSeen.get(result.key) ?? null
      if (repeatOf === null) firstSeen.set(result.key, row.line)
    }
    const focused = row.id === focusedId
    const unfinished = focused && result && result.key.length < fullLength(result.key)
    return { row, result, repeatOf, focused, counted: result && !unfinished }
  })

  const done = items.filter((i) => i.counted)
  const count = (status) => done.filter((i) => i.result.status === status).length
  const invalid = count('invalid')
  const warning = count('warning')
  const problems = invalid + warning
  const filtering = problemsOnly && problems > 0
  const shown = filtering
    ? items.filter((i) => i.focused || (i.result && i.result.status !== 'valid'))
    : items
  const hasNumbers = rows.some((row) => row.text)

  const addList = useCallback((current, id, text) => {
    const pieces = splitList(text)
    const at = current.findIndex((row) => row.id === id)
    const before = current.slice(0, at)
    const after = current.slice(at + 1).filter((row) => row.text)
    const start = current[at].line
    const added = pieces.map(({ piece, line }) => newRow(piece, start + line - 1))
    const shift = added.length ? added[added.length - 1].line - start : 0
    const all = [...before, ...added, ...after.map((row) => ({ ...row, line: row.line + shift }))]
    return { rows: withBlank(all.slice(0, MAX_ITEMS)), skipped: Math.max(0, all.length - MAX_ITEMS) }
  }, [])

  const onType = useCallback((id, text) => {
    setRows((current) =>
      withBlank(current.map((row) => (row.id === id ? { ...row, text } : row))),
    )
  }, [])

  const onPaste = useCallback((id, event) => {
    const text = event.clipboardData.getData('text')
    const input = event.currentTarget
    // Pasting part of a number into a row works like any text box.
    if (splitList(text).length < 2 && input.value) return
    event.preventDefault()
    setRows((current) => {
      const next = addList(current, id, text)
      setSkipped(next.skipped)
      return next.rows
    })
    input.blur()
  }, [addList])

  const onFocus = useCallback((id) => setFocusedId(id), [])
  const onBlur = useCallback((id) => {
    setFocusedId((current) => (current === id ? null : current))
    // Drop a row the person emptied, but keep the last empty one.
    setRows((current) => current.filter((row, i) => row.text || i === current.length - 1))
  }, [])
  const onEnter = useCallback((input) => {
    const inputs = [...document.querySelectorAll('.boxes input')]
    inputs[inputs.indexOf(input) + 1]?.focus()
  }, [])

  const download = () =>
    downloadCsv(done.map(({ row, result, repeatOf }) => ({ line: row.line, result, repeatOf })))

  const reset = (list) => {
    const start = withBlank([])
    const next = list ? addList(start, start[0].id, list) : { rows: start, skipped: 0 }
    setRows(next.rows)
    setSkipped(next.skipped)
    setProblemsOnly(false)
  }

  return (
    <>
      <header>
        <Pattern />
        <div className="wrap">
          <h1>CIN and LLPIN checker</h1>
          <p>Check company and LLP numbers, one or a whole list.</p>
        </div>
      </header>

      <main className="wrap">
        <div className="sheet">
          <p className="how">Type a number in the boxes, or paste your whole list into them.</p>
          <div className="actions">
            <button type="button" onClick={() => reset(EXAMPLE)}>Try an example</button>
            <button type="button" className="quiet" onClick={() => reset('')} disabled={!hasNumbers}>Clear</button>
          </div>
          <p className="privacy">
            Nothing you paste leaves your device. This checks the format only. It does not prove
            that a company or LLP exists.
          </p>

          {done.length > 0 && (
            <div className="summary">
              <p role="status">
                <strong>{done.length} checked</strong>{' '}
                <span className="valid">{count('valid')} correct</span>{' '}
                <span className="warning">{warning} to check</span>{' '}
                <span className="invalid">{invalid} not valid</span>
              </p>
              {problems > 0 && (
                <label className="filter">
                  <input
                    type="checkbox"
                    checked={problemsOnly}
                    onChange={(e) => setProblemsOnly(e.target.checked)}
                  />
                  Show only problems
                </label>
              )}
              <button type="button" className="main-action" onClick={download}>Download for Excel</button>
            </div>
          )}
          {skipped > 0 && (
            <p className="limit">
              Only the first {MAX_ITEMS.toLocaleString('en-IN')} were checked.{' '}
              {skipped.toLocaleString('en-IN')} were left out, so check those separately.
            </p>
          )}

          <ul className="list">
            {shown.map(({ row, result, repeatOf, focused }) => (
              <NumberRow
                key={row.id}
                row={row}
                result={result}
                repeatOf={repeatOf}
                focused={focused}
                open={rows.length <= 11}
                onType={onType}
                onPaste={onPaste}
                onFocus={onFocus}
                onBlur={onBlur}
                onEnter={onEnter}
              />
            ))}
          </ul>

        </div>

        <Guide />
      </main>
    </>
  )
}
