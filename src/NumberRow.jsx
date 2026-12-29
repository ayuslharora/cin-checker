import { memo, useState } from 'react'
import { boxGroups, fullLength, typedValue } from './boxes.js'

const STATUS = {
  valid: { mark: '✓', text: 'Correct format' },
  warning: { mark: '!', text: 'Please check' },
  invalid: { mark: '✕', text: 'Not valid' },
}

// One box per character. A single invisible input sits on top, so typing,
// deleting, pasting and phone keyboards all work as usual.
function BoxInput({ value, result, showMarks, focused, label, handlers }) {
  const [caret, setCaret] = useState(0)
  const covers = (list, i) => list.some((p) => p.start !== null && i >= p.start && i < p.end)
  const tone = (i) => {
    if (!showMarks || !result) return ''
    if (covers(result.errors, i) || i >= fullLength(value)) return ' bad'
    return covers(result.warnings, i) ? ' warn' : ''
  }
  const groups = boxGroups(value)
  const active = Math.min(caret, groups.flat().length - 1)
  // Company numbers get a dash between parts. Partnership numbers have a real hyphen.
  const dashed = fullLength(value) === 21

  // Tapping a box selects that character, so typing replaces it.
  const pick = (event) => {
    const input = event.currentTarget
    const boxes = [...input.parentElement.querySelectorAll('[data-at]')]
    const hit = boxes.find((box) => {
      const r = box.getBoundingClientRect()
      return event.clientX >= r.left && event.clientX <= r.right &&
        event.clientY >= r.top && event.clientY <= r.bottom
    })
    const at = hit ? Math.min(Number(hit.dataset.at), value.length) : value.length
    input.setSelectionRange(at, Math.min(at + 1, value.length))
    setCaret(at)
  }

  return (
    <div className="boxes">
      {groups.map((group, index) => (
        <span className="group" key={group[0]} aria-hidden="true">
          {group.map((at) => {
            const char = value[at] ?? ''
            const dash = group.length === 1 && at === 3 && (char === '' || char === '-')
            return (
              <span
                className={`${dash ? 'dash' : char ? 'box full' : 'box'}${tone(at)}${focused && at === active ? ' active' : ''}`}
                data-at={at}
                key={at}
              >
                {dash ? '-' : char}
              </span>
            )
          })}
          {dashed && index < groups.length - 1 && <span className="dash">-</span>}
        </span>
      ))}
      <input
        value={value}
        aria-label={label}
        spellCheck="false"
        autoCapitalize="characters"
        autoCorrect="off"
        autoComplete="off"
        enterKeyHint="next"
        onClick={pick}
        onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
        {...handlers}
      />
    </div>
  )
}

function NumberRow({ row, result, repeatOf, focused, open, onType, onPaste, onFocus, onBlur, onEnter }) {
  const value = result ? result.key : typedValue(row.text)
  const unfinished = focused && value.length < fullLength(value)
  const show = result && !unfinished
  const status = show ? STATUS[result.status] : null
  const marked = show ? [...result.errors, ...result.warnings] : []

  return (
    <li className={show ? `card ${result.status}` : 'card blank'}>
      {result && (
        <div className="card-top">
          {show ? (
            <span className="status">
              <span className="mark" aria-hidden="true">{status.mark}</span>
              {status.text}
            </span>
          ) : (
            <span className="progress">{value.length} of {fullLength(value)} typed</span>
          )}
          <span className="line">Line {row.line}</span>
        </div>
      )}

      {show && result.summary && <p className="summary-line">{result.summary}</p>}

      <BoxInput
        value={value}
        result={result}
        showMarks={Boolean(show)}
        focused={focused}
        label={result ? `Number on line ${row.line}` : 'Type or paste a CIN or LLPIN'}
        handlers={{
          onChange: (e) => {
            const input = e.target
            const raw = input.value
            const next = typedValue(raw)
            // Keep the cursor in place when a character in the middle is replaced.
            if (next !== raw) {
              const at = next.length === raw.length ? input.selectionStart : next.length
              input.value = next
              input.setSelectionRange(at, at)
            }
            onType(row.id, next)
          },
          onPaste: (e) => onPaste(row.id, e),
          onFocus: () => onFocus(row.id),
          onBlur: () => onBlur(row.id),
          onKeyDown: (e) => e.key === 'Enter' && onEnter(e.currentTarget),
        }}
      />

      {marked.map((p) => (
        <p className={result.errors.includes(p) ? 'message error' : 'message caution'} key={p.message}>
          {p.message}
        </p>
      ))}

      {show && result.parts.length > 0 && (
        <details open={open}>
          <summary>What each part means</summary>
          <dl className="breakdown">
            {result.parts
              .filter((part) => part.key !== 'hyphen')
              .map((part) => (
                <div className={part.status} key={part.key}>
                  <dt>{part.text}</dt>
                  <dd>
                    <span>{part.label}</span>
                    <strong>{part.meaning}</strong>
                  </dd>
                </div>
              ))}
          </dl>
        </details>
      )}

      {show && result.missing && <p className="note">{result.missing}</p>}
      {show && repeatOf !== null && <p className="note repeat">Repeated: same as line {repeatOf}.</p>}
      {show && result.notes.map((note) => <p className="note" key={note}>{note}</p>)}
    </li>
  )
}

export default memo(NumberRow)
