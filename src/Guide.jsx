import { useState } from 'react'
import { boxGroups } from './boxes.js'
import { COMPANY_TYPES, STATES } from './rules/cin.js'
import { INDUSTRIES_2004, INDUSTRIES_2008 } from './rules/industries.js'

const industryCodes = [
  ...new Set([...Object.keys(INDUSTRIES_2004), ...Object.keys(INDUSTRIES_2008)]),
].sort()

const industryRows = industryCodes.map((code) => [
  code,
  INDUSTRIES_2004[code] ?? 'Not used',
  INDUSTRIES_2008[code] ?? 'Not used',
])
const byName = (a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0])
const stateRows = Object.entries(STATES).sort(byName)
const typeRows = Object.entries(COMPANY_TYPES)

function CodeList({ title, headings, rows }) {
  return (
    <details className="codes">
      <summary>{title}</summary>
      <div className="codes-scroll" tabIndex={0} role="region" aria-label={title}>
        <table>
          <thead>
            <tr>{headings.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([code, ...names]) => (
              <tr key={code}>
                <th scope="row">{code}</th>
                {names.map((name, i) => <td key={i}>{name}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

const groups = boxGroups('')

// The size of a part. Pointing at it (or tapping it) shows where it sits in the number.
function SizeHint({ index, size }) {
  const [open, setOpen] = useState(false)
  const first = groups[index][0] + 1
  const last = groups[index].at(-1) + 1
  const where = first === last ? `Character ${first}` : `Characters ${first} to ${last}`
  const onMouse = (value) => (e) => e.pointerType === 'mouse' && setOpen(value)

  return (
    <span className="hint">
      <button
        type="button"
        aria-expanded={open}
        onPointerEnter={onMouse(true)}
        onPointerLeave={onMouse(false)}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        onClick={(e) => {
          const byMouse = e.nativeEvent.pointerType === 'mouse'
          setOpen((now) => byMouse || !now)
        }}
      >
        {size}
      </button>
      {open && (
        <span className="hint-pop" role="status">
          <span className="mini" aria-hidden="true">
            {groups.map((group, g) => (
              <span className={g === index ? 'on' : undefined} key={group[0]}>
                {group.map((at) => <i key={at} />)}
              </span>
            ))}
          </span>
          {where} of 21
        </span>
      )}
    </span>
  )
}

function Part({ name, index, size, children }) {
  return (
    <li>
      <h3>{name} <SizeHint index={index} size={size} /></h3>
      <div>{children}</div>
    </li>
  )
}

export default function Guide() {
  return (
    <section className="guide">
      <h2>What a CIN tells you</h2>
      <p>
        Every company registered in India gets a Corporate Identification Number (CIN).
        It has 21 characters in six parts, always in this order.
      </p>
      <ol>
        <Part name="Listed or unlisted" index={0} size="1 letter">
          <p>
            <b>L</b> means listed: the company's shares are traded on a stock exchange, so the
            public can buy them.
          </p>
          <p>
            <b>U</b> means unlisted: the shares are not traded on a stock exchange. Most companies
            are unlisted.
          </p>
        </Part>
        <Part name="Industry code" index={1} size="5 digits">
          <p>
            The company's main business when it got this number. The first two digits give the
            broad industry. The codes were revised in 2008, so one code can mean different things
            in the old and new standards.
          </p>
          <CodeList
            title="See all industry codes"
            headings={['Starts with', 'Old standard (2004)', 'New standard (2008)']}
            rows={industryRows}
          />
        </Part>
        <Part name="State" index={2} size="2 letters">
          <p>The state where the company's registered office is. Some states have more than one code.</p>
          <CodeList title="See all state codes" headings={['Code', 'State']} rows={stateRows} />
        </Part>
        <Part name="Year" index={3} size="4 digits">
          <p>The year the company was legally formed, called its year of incorporation.</p>
        </Part>
        <Part name="Company type" index={4} size="3 letters">
          <p>
            What kind of company it is. The two you will see most are <b>PTC</b>, a private limited
            company, and <b>PLC</b>, a public limited company. A public limited company can still
            be unlisted.
          </p>
          <CodeList title="See all company types" headings={['Code', 'Company type']} rows={typeRows} />
        </Part>
        <Part name="Registration number" index={5} size="6 digits">
          <p>The number given to the company by the Registrar of Companies, the office that registers it.</p>
        </Part>
      </ol>

      <h2>What an LLPIN tells you</h2>
      <p>
        A Limited Liability Partnership gets an LLPIN instead: 3 letters, a hyphen and 4 digits.
        It only identifies the partnership. It does not include the state, year, industry or type.
      </p>
    </section>
  )
}
