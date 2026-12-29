const STATUS = {
  valid: { mark: '✓', text: 'Correct format' },
  warning: { mark: '!', text: 'Please check' },
  invalid: { mark: '✕', text: 'Not valid' },
}

// One box per character, grouped by part, like the boxes on a government form.
function Boxes({ parts, errors, warnings }) {
  const covers = (list, i) => list.some((p) => p.start !== null && i >= p.start && i < p.end)
  return (
    <div className="boxes" aria-hidden="true">
      {parts.map((part) => (
        <span className="group" key={part.key} style={{ flexGrow: part.text.length }} title={part.label}>
          {[...part.text].map((char, i) => {
            const at = part.start + i
            const tone = covers(errors, at) ? ' bad' : covers(warnings, at) ? ' warn' : ''
            return (
              <span className={`box${tone}`} key={at}>
                {char}
              </span>
            )
          })}
        </span>
      ))}
    </div>
  )
}

export default function ResultCard({ result, open }) {
  const { status, line, value, parts, summary, errors, warnings, notes, missing, repeatOf } = result
  const { mark, text } = STATUS[status]
  return (
    <li className={`card ${status}`}>
      <div className="card-top">
        <span className="status">
          <span className="mark" aria-hidden="true">{mark}</span>
          {text}
        </span>
        <span className="line">Line {line}</span>
      </div>

      {summary && <p className="summary-line">{summary}</p>}
      <p className={parts.length ? 'sr-only' : 'number'}>{value}</p>
      {parts.length > 0 && <Boxes parts={parts} errors={errors} warnings={warnings} />}

      {[...errors, ...warnings].map((p) => (
        <p className={errors.includes(p) ? 'message error' : 'message caution'} key={p.message}>
          {p.message}
        </p>
      ))}

      {parts.length > 0 && (
        <details open={open}>
          <summary>What each part means</summary>
          <dl className="breakdown">
            {parts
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

      {missing && <p className="note">{missing}</p>}
      {repeatOf !== null && <p className="note repeat">Repeated: same as line {repeatOf}.</p>}
      {notes.map((note) => (
        <p className="note" key={note}>{note}</p>
      ))}
    </li>
  )
}
