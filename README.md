# CleanSheet

A small tool to check a CSV file for common data quality problems:
duplicate rows and empty cells. Built with React, Vite, TypeScript,
Tailwind CSS and PapaParse. It runs fully in the browser, so your
file never leaves your computer.

## Run it

```
cd app
npm install
npm run dev
```

## Status

Day 9 of 10 (30 Dec 2026): upload a CSV file, preview the first
20 rows in a table, and see duplicate rows and empty cells
counted and marked in the table, with totals for rows, columns
and issues. A cell with only spaces counts as empty. Parsing is
done by PapaParse in the browser, so quoted commas stay inside
one cell. Duplicate rows can be removed after a preview lists
exactly which rows will go. Empty cells can be handled too:
choose to leave them unchanged or remove the rows that contain
them, with a preview of the affected rows and how many rows are
left. Nothing changes until you apply, and the original file is
never modified. The cleaned data can now be downloaded as a new
CSV file (`cleaned-<your-file>.csv`) with the same column names;
PapaParse writes it back, so cells with commas stay quoted as one
cell. If issues are still in the data, the download box says so
before you download. Bad files now get a clear message instead of
a broken table: a file that is not .csv, an empty 0-byte file, a
binary file renamed to .csv, quotes that are not closed, blank
lines only, or a blank first row with no column names. Files that
open but look odd (blank or repeated column names, rows wider
than the header, header row only) show a warning that says what
to watch. A "Check another file" button clears the table so a new
file can be picked, and the same file can be picked again after
an error. Rows with fewer cells than the columns now warn too,
with the missing cells shown as empty, and if cleaning removes
every data row the page says so before you download. Sample
cases in `app/tests/sample-cases.mjs` check the tricky inputs:
quoted commas, a quoted line break, escaped quotes, an empty
file, blank lines only, a header-only file, an all-duplicate
file, a short row, and the download round trip. Run them with
`node tests/sample-cases.mjs` from the `app` folder.

The example file (`app/public/example.csv`) has one duplicate row
and one empty cell on purpose, so the checks have something to find.
