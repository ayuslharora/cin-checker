import { useDeferredValue, useMemo, useRef, useState } from 'react'
import ResultCard from './ResultCard.jsx'
import { checkList, MAX_ITEMS } from './rules/cin.js'

// Sample numbers that show each kind of result.
const EXAMPLE = [
  'L17110MH1973PLC019786',
  'u72200ka2015ptc079563',
  'U74999DL2O18PTC123456',
  'U01100TN2020XYZ654321',
  'AAB-1234',
  'AAC5678',
].join('\n')

export default function App() {
  const [text, setText] = useState('')
  const [problemsOnly, setProblemsOnly] = useState(false)
  const input = useRef(null)
  const deferred = useDeferredValue(text)
  const { results, skipped } = useMemo(() => checkList(deferred), [deferred])

  const count = (status) => results.filter((r) => r.status === status).length
  const invalid = count('invalid')
  const warning = count('warning')
  const problems = invalid + warning
  const filtering = problemsOnly && problems > 0
  const shown = filtering ? results.filter((r) => r.status !== 'valid') : results

  const clear = () => {
    setText('')
    setProblemsOnly(false)
    input.current.focus()
  }

  return (
    <>
      <header>
        <div className="wrap">
          <h1>CIN and LLPIN checker</h1>
          <p>Paste your list of company and LLP numbers. Each one is checked as you type.</p>
        </div>
      </header>

      <main className="wrap">
        <section className="entry">
          <label htmlFor="list">Your numbers, one on each line</label>
          <textarea
            id="list"
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'L17110MH1973PLC019786\nAAB-1234'}
            rows={8}
            spellCheck="false"
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
          />
          <div className="actions">
            <button type="button" onClick={() => setText(EXAMPLE)}>Try an example</button>
            <button type="button" onClick={clear} disabled={!text}>Clear</button>
          </div>
          <p className="privacy">
            Nothing you paste leaves your device. This checks the format only. It does not prove
            that a company or LLP exists.
          </p>
        </section>

        <section className="results">
          <h2 className="sr-only">Results</h2>
          {results.length === 0 ? (
            <div className="empty">
              <p>Results appear here. A CIN has 21 characters in six parts:</p>
              <dl>
                <div><dt>L</dt><dd>Listed (L) or unlisted (U)</dd></div>
                <div><dt>17110</dt><dd>Industry code</dd></div>
                <div><dt>MH</dt><dd>State of registration</dd></div>
                <div><dt>1973</dt><dd>Year of incorporation</dd></div>
                <div><dt>PLC</dt><dd>Company type</dd></div>
                <div><dt>019786</dt><dd>Registration number</dd></div>
              </dl>
              <p>An LLPIN, for a Limited Liability Partnership, looks like AAB-1234.</p>
            </div>
          ) : (
            <>
              <div className="summary">
                <p role="status">
                  <strong>{results.length} checked:</strong>{' '}
                  <span className="valid">{count('valid')} correct</span>,{' '}
                  <span className="warning">{warning} to check</span>,{' '}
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
              </div>
              {skipped > 0 && (
                <p className="limit">
                  Only the first {MAX_ITEMS.toLocaleString('en-IN')} were checked.{' '}
                  {skipped.toLocaleString('en-IN')} were left out, so check those separately.
                </p>
              )}
              <ul>
                {shown.map((result) => (
                  <ResultCard key={result.id} result={result} open={results.length <= 10} />
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
    </>
  )
}
