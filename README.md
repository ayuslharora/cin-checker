# CIN and LLPIN checker

Paste a list of Indian company (CIN) and Limited Liability Partnership (LLPIN) numbers.
Each one is checked, and you see exactly what is wrong or what the number says.

Everything runs in the browser. Nothing pasted is sent anywhere.

## Run it

    npm install
    npm run dev     # local page
    npm test        # checking rules
    npm run build   # production build

## The rules

All rules are in `src/rules/cin.js`, with tests in `src/rules/cin.test.js`.

A CIN is 21 characters: listing (L or U), industry code (5 digits), state (2 letters),
year (4 digits), company type (3 letters), registration number (6 digits).
An LLPIN is 3 letters, a hyphen and 4 digits, and carries no other details.

Choices worth knowing:

- Format only. A valid result does not mean the company exists.
- No official list of state or company type codes was found, so unknown codes are
  warnings, not errors. Older and newer spellings (for example UR and UT) are both accepted.
- The industry code is checked to be five digits. Its name is looked up from the first two
  digits in `src/rules/industries.js`. The 2004 and 2008 industry lists disagree, so the
  page shows the name from both.
- At most 1,000 numbers are checked at once.

## Later

Company details from FileSure's API for sample companies, and a short explanation using Groq.
Both keys must stay on a server function, never in the browser code.
