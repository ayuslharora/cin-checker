# CIN and LLPIN checker

Type or paste Indian company numbers (CIN) and Limited Liability Partnership numbers (LLPIN),
one or a whole list. Each one is checked. You see what every part means, or exactly what is wrong.

**Try it:** https://cin-checker-delta-eight.vercel.app

Everything runs in the browser. The numbers you enter are not sent anywhere.

## What the numbers look like

A CIN has 21 characters in six parts, for example `L17110MH1973PLC019786`:

| Part | Example | Meaning |
| --- | --- | --- |
| Listing | `L` | Listed (`L`) or unlisted (`U`) |
| Industry code | `17110` | Main business of the company |
| State | `MH` | State of the registered office |
| Year | `1973` | Year of incorporation |
| Company type | `PLC` | Private, public, one person and so on |
| Registration number | `019786` | Given by the Registrar of Companies |

An LLPIN is 3 letters, a hyphen and 4 digits, for example `AAB-1234`. It carries no other details.

## Questions and answers

### Does "Correct format" mean the company exists?

No. It means the number is written correctly. Neither number has a check digit, so a made-up
number can still have the correct format. To know whether a company exists, look it up in the
Ministry of Corporate Affairs records.

### Why is an unknown state or company type only a warning?

We did not find an official published list of these codes, and the sources we compared disagree
on some of them. Our list may be incomplete, so the page asks you to check the number instead of
calling it wrong. Where sources give two codes for a state, such as `UR` and `UT` for
Uttarakhand, both are accepted.

### Why does each company show two industries?

The industry codes were revised in 2008, and the same code can mean different things before and
after. For example, `17` is textiles in the 2004 standard and paper in the 2008 one. We found no
official date for when company numbers moved to the new codes, so the page shows both.

The names come from the first two digits, which give the broad industry. They follow the United
Nations classification (ISIC Revision 3.1 and Revision 4) that the Indian standards are based on.

### Is there a limit?

Yes, 1,000 numbers at once. If you paste more, the page tells you how many were left out.

## Run it yourself

    npm install
    npm run dev     # local page
    npm test        # all tests
    npm run build   # production build

## Where things are

- `src/rules/cin.js`: all the checking rules
- `src/rules/industries.js`: industry names by code
- `src/boxes.js`: how a number is laid out in boxes
- `src/spreadsheet.js`: the Excel download
- `src/*.jsx`: the page itself, built with React and Vite

Each of the first four has a test file beside it.

## Next steps

Company details from FileSure's API for sample companies, and a short explanation using Groq.
Both keys will stay in a server function, never in the browser code.
