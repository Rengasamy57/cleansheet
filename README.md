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

Day 4 of 10 (25 Dec 2026): upload a CSV file, preview the first
20 rows in a table, and see duplicate rows and empty cells
counted and marked in the table, with totals for rows, columns
and issues. A cell with only spaces counts as empty. Parsing is
done by PapaParse in the browser, so quoted commas stay inside
one cell. Removing duplicates comes next.

The example file (`app/public/example.csv`) has one duplicate row
and one empty cell on purpose, so the checks have something to find.
