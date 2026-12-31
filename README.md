# CleanSheet

A small tool to check a CSV file for common data quality problems:
duplicate rows and empty cells. Built with React, Vite, TypeScript,
Tailwind CSS and PapaParse. It runs fully in the browser, so your
file never leaves your computer.

## Screenshots

![Home screen](screenshots/home.png)

![Checking example.csv](screenshots/results.png)

## What it does

- Upload a CSV file and preview the first 20 rows in a table.
- Counts total rows, columns and issues.
- Marks duplicate rows and empty cells in the table, with a text
  label, not colour alone. A cell with only spaces counts as empty.
- Remove duplicate rows, after a preview lists exactly which rows
  will go and how many rows are left.
- Handle empty cells: leave them unchanged, or remove the rows
  that contain them, again with a preview first.
- Download the cleaned data as a new CSV file with the same column
  names. If issues are still in the data, the page says so before
  you download.
- Nothing changes until you apply a change, and the original file
  is never modified.

Parsing is done by PapaParse, so quoted commas stay inside one
cell, and the download writes them back quoted. Bad files get a
clear message instead of a broken table: a file that is not .csv,
an empty file, a binary file renamed to .csv, quotes that are not
closed, blank lines only, or a blank first row. Files that open
but look odd, like blank or repeated column names or rows with
more or fewer cells than the header, show a warning.

## Try it

The example file (`app/public/example.csv`) has one duplicate row
and one empty cell on purpose, so the checks have something to
find. You can also download it from the home screen.

## Run it

```
cd app
npm install
npm run dev
```

## Tests

Sample cases check the tricky inputs: quoted commas, a quoted
line break, escaped quotes, an empty file, blank lines only, a
header-only file, an all-duplicate file, a short row, and the
download round trip.

```
cd app
node tests/sample-cases.mjs
```
