// Sample cases for CleanSheet. Run from the app folder:
//   node tests/sample-cases.mjs
// These check the parsing rules the app depends on: quoted commas
// stay in one cell, an empty file has no rows, and a file where
// every row is the same counts all but the first as duplicates.

import Papa from "papaparse";

let failed = 0;

function check(name, condition) {
  if (condition) {
    console.log(`pass: ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL: ${name}`);
  }
}

function parse(text) {
  return Papa.parse(text, { skipEmptyLines: "greedy" }).data;
}

// Same duplicate rule as the app: a row is a duplicate when every
// cell matches an earlier row exactly.
function duplicateCount(rows, columnCount) {
  const seen = new Set();
  let duplicates = 0;
  for (const row of rows) {
    const key = JSON.stringify(
      Array.from({ length: columnCount }, (_, i) => row[i] ?? ""),
    );
    if (seen.has(key)) duplicates += 1;
    seen.add(key);
  }
  return duplicates;
}

// 1. Quoted comma stays inside one cell.
const quoted = parse('name,city\nMeena,"Madurai, South"\nArun,Chennai\n');
check("quoted comma is one cell", quoted[1][1] === "Madurai, South");
check("quoted comma row has 2 cells", quoted[1].length === 2);

// 2. A quoted cell can hold a line break and escaped quotes.
const tricky = parse('name,note\nArun,"line1\nline2"\nPriya,"say ""hi"""\n');
check("quoted line break stays in cell", tricky[1][1] === "line1\nline2");
check("escaped quotes read back", tricky[2][1] === 'say "hi"');

// 3. Empty file and blank-lines-only file have no rows to check.
check("empty file has no rows", parse("").length === 0);
check("blank lines only has no rows", parse("\n\n\n").length === 0);

// 4. Header only: column names, no data rows.
const headerOnly = parse("name,city\n");
check("header only has 1 row", headerOnly.length === 1);

// 5. All-duplicate file: 4 same rows, 3 duplicates, 1 row left
// after removal.
const allSame = parse(
  "name,city\nArun,Chennai\nArun,Chennai\nArun,Chennai\nArun,Chennai\n",
);
const [, ...allSameRows] = allSame;
check(
  "all-duplicate file counts 3 duplicates",
  duplicateCount(allSameRows, 2) === 3,
);

// 6. Short row: missing last cell reads as empty, not shifted.
const short = parse("name,city,marks\nArun,Chennai\n");
check("short row keeps its cells in place", short[1][1] === "Chennai");
check("short row missing cell is empty", (short[1][2] ?? "") === "");

// 7. Download round trip: writing the table back keeps a quoted
// comma as one cell when the file is opened again.
const written = Papa.unparse([
  ["name", "city"],
  ["Meena", "Madurai, South"],
]);
check(
  "download keeps quoted comma as one cell",
  parse(written)[1][1] === "Madurai, South",
);

if (failed > 0) {
  console.log(`${failed} case(s) failed`);
  process.exit(1);
}
console.log("All sample cases passed.");
