import { useRef, useState } from "react";
import Papa from "papaparse";

// Day 9: upload a CSV, preview the first 20 rows, flag duplicate
// rows and empty cells, remove duplicates after a preview, choose
// to leave empty cells or remove their rows after a preview, and
// download the cleaned CSV with the original column names kept.
// Bad files get a clear message instead of a broken table: wrong
// type, empty file, binary file, broken quotes, or no header row.
// Odd but usable files (blank or repeated column names, rows wider
// than the header) open with a warning that says what to watch.

type Sheet = {
  fileName: string;
  columns: string[];
  rows: string[][];
  warnings: string[];
};

export default function App() {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const [showRemovePreview, setShowRemovePreview] = useState(false);
  const [removedCount, setRemovedCount] = useState(0);
  const [showEmptyPreview, setShowEmptyPreview] = useState(false);
  const [emptyChoice, setEmptyChoice] = useState<"leave" | "remove">("leave");
  const [emptyMessage, setEmptyMessage] = useState("");
  const [downloadMessage, setDownloadMessage] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function clearAll() {
    setSheet(null);
    setError("");
    setShowRemovePreview(false);
    setRemovedCount(0);
    setShowEmptyPreview(false);
    setEmptyChoice("leave");
    setEmptyMessage("");
    setDownloadMessage("");
    if (fileInput.current) fileInput.current.value = "";
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setShowRemovePreview(false);
    setRemovedCount(0);
    setShowEmptyPreview(false);
    setEmptyChoice("leave");
    setEmptyMessage("");
    setDownloadMessage("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSheet(null);
      setError(
        `"${file.name}" is not a .csv file. Pick a CSV file and try again.`,
      );
      return;
    }
    if (file.size === 0) {
      setSheet(null);
      setError(
        `"${file.name}" is empty, 0 bytes. There is nothing in it to check.`,
      );
      return;
    }
    // A renamed photo or zip still ends in .csv, but it has null
    // bytes in it. Plain CSV text never does.
    const start = await file.slice(0, 4096).text();
    if (start.includes("\0")) {
      setSheet(null);
      setError(
        `"${file.name}" does not look like plain CSV text. It may be another kind of file with .csv added to the name.`,
      );
      return;
    }

    // PapaParse skips a first row of only commas as an empty line,
    // which would quietly turn the first data row into the header.
    const firstLine = start.split(/\r?\n/)[0] ?? "";
    if (/^[\s,;]+$/.test(firstLine) && firstLine.includes(",")) {
      setSheet(null);
      setError(
        `The first row of "${file.name}" is blank, so there are no column names to read. Put column names in the first row and try again.`,
      );
      return;
    }

    Papa.parse<string[]>(file, {
      skipEmptyLines: "greedy",
      complete: (result) => {
        const quoteError = result.errors.find(
          (parseError) => parseError.type === "Quotes",
        );
        if (quoteError) {
          setSheet(null);
          setError(
            `The quotes in "${file.name}" are not closed properly, so rows cannot be read safely. Fix the quotes and try again.`,
          );
          return;
        }
        const [header, ...rows] = result.data;
        if (!header || header.length === 0) {
          setSheet(null);
          setError(
            `"${file.name}" has no readable rows. It may be only blank lines.`,
          );
          return;
        }
        if (header.every((column) => column.trim() === "")) {
          setSheet(null);
          setError(
            `The first row of "${file.name}" is blank, so there are no column names to read. Put column names in the first row and try again.`,
          );
          return;
        }
        const warnings: string[] = [];
        const blankNames = header.filter(
          (column) => column.trim() === "",
        ).length;
        if (blankNames > 0) {
          warnings.push(
            `${blankNames} column ${blankNames === 1 ? "name is" : "names are"} blank in the first row.`,
          );
        }
        const seenNames = new Set<string>();
        const repeatedNames = new Set<string>();
        header.forEach((column) => {
          const name = column.trim().toLowerCase();
          if (name && seenNames.has(name)) repeatedNames.add(column.trim());
          seenNames.add(name);
        });
        if (repeatedNames.size > 0) {
          warnings.push(
            `Column ${repeatedNames.size === 1 ? "name" : "names"} repeated in the first row: ${[...repeatedNames].join(", ")}.`,
          );
        }
        const wideRows = rows.filter((row) => row.length > header.length);
        if (wideRows.length > 0) {
          warnings.push(
            `${wideRows.length} ${wideRows.length === 1 ? "row has" : "rows have"} more cells than the ${header.length} columns. Extra cells are not shown in the table and will not be in the download.`,
          );
        }
        const shortRows = rows.filter((row) => row.length < header.length);
        if (shortRows.length > 0) {
          warnings.push(
            `${shortRows.length} ${shortRows.length === 1 ? "row has" : "rows have"} fewer cells than the ${header.length} columns. The missing cells are shown as empty.`,
          );
        }
        if (rows.length === 0) {
          warnings.push(
            "Only the header row is in this file. There are no data rows to check.",
          );
        }
        setSheet({ fileName: file.name, columns: header, rows, warnings });
      },
      error: () => {
        setSheet(null);
        setError("Could not read that file. Check it is a plain CSV and try again.");
      },
    });
  }

  function removeDuplicates() {
    if (!sheet) return;
    const seen = new Set<string>();
    const kept = sheet.rows.filter((row) => {
      const key = JSON.stringify(
        sheet.columns.map((_, cellIndex) => row[cellIndex] ?? ""),
      );
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    setDownloadMessage("");
    setRemovedCount(sheet.rows.length - kept.length);
    setSheet({ ...sheet, rows: kept });
    setShowRemovePreview(false);
  }

  function applyEmptyChoice() {
    if (!sheet) return;
    if (emptyChoice === "leave") {
      setEmptyMessage(
        "Empty cells left unchanged. The table still shows them marked, and your original file is unchanged.",
      );
      setShowEmptyPreview(false);
      return;
    }
    setDownloadMessage("");
    const kept = sheet.rows.filter((row) =>
      sheet.columns.every((_, cellIndex) => (row[cellIndex] ?? "").trim() !== ""),
    );
    const removed = sheet.rows.length - kept.length;
    setSheet({ ...sheet, rows: kept });
    setEmptyMessage(
      `Removed ${removed} ${removed === 1 ? "row" : "rows"} with empty cells. The table below is the cleaned data. Your original file is unchanged.`,
    );
    setShowEmptyPreview(false);
  }

  function downloadCleanedCsv() {
    if (!sheet) return;
    // PapaParse writes the CSV back, so a cell with a comma in it
    // (like "Madurai, South") stays inside quotes as one cell.
    // Every row is padded to the column count, so no cell shifts.
    const csv = Papa.unparse([
      sheet.columns,
      ...sheet.rows.map((row) =>
        sheet.columns.map((_, cellIndex) => row[cellIndex] ?? ""),
      ),
    ]);
    const baseName = sheet.fileName.replace(/\.csv$/i, "");
    const downloadName = `cleaned-${baseName}.csv`;
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = downloadName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDownloadMessage(
      `Downloaded ${downloadName} with ${sheet.rows.length} ${sheet.rows.length === 1 ? "row" : "rows"} and the same column names. Your original file is unchanged.`,
    );
  }

  const previewRows = sheet ? sheet.rows.slice(0, 20) : [];

  // A row is a duplicate when every cell matches an earlier row exactly.
  // duplicateOf maps the row index to the first row it copies (0-based).
  const duplicateOf = new Map<number, number>();
  if (sheet) {
    const firstSeen = new Map<string, number>();
    sheet.rows.forEach((row, index) => {
      const key = JSON.stringify(
        sheet.columns.map((_, cellIndex) => row[cellIndex] ?? ""),
      );
      const first = firstSeen.get(key);
      if (first === undefined) {
        firstSeen.set(key, index);
      } else {
        duplicateOf.set(index, first);
      }
    });
  }

  // An empty cell is a missing cell, or one with only spaces in it.
  // Counted across all rows, not just the preview.
  let emptyCellCount = 0;
  const rowsWithEmptyCells = new Set<number>();
  if (sheet) {
    sheet.rows.forEach((row, rowIndex) => {
      sheet.columns.forEach((_, cellIndex) => {
        if ((row[cellIndex] ?? "").trim() === "") {
          emptyCellCount += 1;
          rowsWithEmptyCells.add(rowIndex);
        }
      });
    });
  }

  const issueCount = duplicateOf.size + emptyCellCount;

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-8">
      <header className="border-b-2 border-green-800 pb-4">
        <h1 className="text-3xl font-bold text-green-900">CleanSheet</h1>
        <p className="mt-1 text-base">
          Check a CSV file for duplicate rows and empty cells before you use it.
        </p>
      </header>

      <main className="flex-1 py-6">
        <div className="border border-stone-400 bg-white p-4">
          <label htmlFor="csv-file" className="text-base font-semibold">
            Choose a CSV file
          </label>
          <p className="mt-1 text-sm text-stone-700">
            The file is read on this device only. Nothing is uploaded.
          </p>
          <input
            ref={fileInput}
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            className="mt-3 block w-full text-base file:mr-3 file:min-h-11 file:border-0 file:bg-green-800 file:px-5 file:py-2 file:font-semibold file:text-white hover:file:bg-green-900"
            onChange={(event) => {
              void handleFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <p className="mt-3 text-sm">
            No file handy?{" "}
            <a href="/example.csv" download className="font-semibold text-green-900 underline">
              Download example.csv
            </a>{" "}
            and upload it here. It has one duplicate row and one empty cell on purpose.
          </p>
        </div>

        {error && (
          <div role="alert" className="mt-4 border border-red-800 bg-red-50 px-4 py-3 text-red-900">
            <p className="text-base font-semibold">That file could not be checked.</p>
            <p className="mt-1 text-base">{error}</p>
            <button
              type="button"
              onClick={clearAll}
              className="mt-3 min-h-11 border border-red-800 bg-white px-5 py-2 font-semibold text-red-900 hover:bg-red-100"
            >
              Clear and pick another file
            </button>
          </div>
        )}

        {sheet && (
          <section className="mt-6" aria-label="CSV preview">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{sheet.fileName}</h2>
              <button
                type="button"
                onClick={clearAll}
                className="min-h-11 border border-stone-500 bg-white px-5 py-2 font-semibold hover:bg-stone-100"
              >
                Check another file
              </button>
            </div>
            {sheet.warnings.length > 0 && (
              <div className="mt-3 border border-amber-800 bg-amber-50 px-4 py-3 text-amber-900">
                <p className="text-base font-semibold">
                  This file opened, but check {sheet.warnings.length === 1 ? "this" : "these"} first:
                </p>
                <ul className="mt-1 list-disc pl-5 text-base">
                  {sheet.warnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-1 text-sm text-stone-700">
              {sheet.rows.length} rows, {sheet.columns.length} columns.
              {sheet.rows.length > 20
                ? " Showing the first 20 rows."
                : " Showing all rows."}
            </p>
            <p className="mt-2 text-base font-semibold">
              {issueCount === 0
                ? "No issues found. No duplicate rows and no empty cells."
                : `${issueCount} ${issueCount === 1 ? "issue" : "issues"} found in total.`}
            </p>
            <ul className="mt-1 list-disc pl-5 text-base">
              <li>
                {duplicateOf.size === 0
                  ? "No duplicate rows."
                  : duplicateOf.size === 1
                    ? "1 duplicate row, marked in the table."
                    : `${duplicateOf.size} duplicate rows, marked in the table.`}
              </li>
              <li>
                {emptyCellCount === 0
                  ? "No empty cells."
                  : emptyCellCount === 1
                    ? `1 empty cell in row ${[...rowsWithEmptyCells][0] + 1}, marked in the table.`
                    : `${emptyCellCount} empty cells in ${rowsWithEmptyCells.size} ${rowsWithEmptyCells.size === 1 ? "row" : "rows"}, marked in the table.`}
              </li>
            </ul>

            {removedCount > 0 && (
              <p className="mt-3 border border-green-800 bg-green-50 px-4 py-3 text-base text-green-900">
                Removed {removedCount} duplicate{" "}
                {removedCount === 1 ? "row" : "rows"}. The table below is the
                cleaned data. Your original file is unchanged.
              </p>
            )}

            {sheet.rows.length === 0 && (removedCount > 0 || emptyMessage) && (
              <p className="mt-3 border border-amber-800 bg-amber-50 px-4 py-3 text-base text-amber-900">
                No data rows are left after cleaning. A download now will
                have only the column names. Your original file is unchanged.
              </p>
            )}

            {duplicateOf.size > 0 && !showRemovePreview && (
              <button
                type="button"
                onClick={() => setShowRemovePreview(true)}
                className="mt-4 min-h-11 bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900"
              >
                Remove duplicate rows
              </button>
            )}

            {duplicateOf.size > 0 && showRemovePreview && (
              <div className="mt-4 border border-amber-800 bg-amber-50 p-4">
                <h3 className="text-base font-semibold">
                  Preview before removing
                </h3>
                <p className="mt-1 text-base">
                  This will remove {duplicateOf.size} duplicate{" "}
                  {duplicateOf.size === 1 ? "row" : "rows"}:{" "}
                  {[...duplicateOf.entries()]
                    .map(
                      ([row, first]) =>
                        `row ${row + 1} (same as row ${first + 1})`,
                    )
                    .join(", ")}
                  . Rows left after: {sheet.rows.length - duplicateOf.size}{" "}
                  of {sheet.rows.length}. Nothing changes until you apply.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={removeDuplicates}
                    className="min-h-11 bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900"
                  >
                    Apply removal
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowRemovePreview(false)}
                    className="min-h-11 border border-stone-500 bg-white px-5 py-2 font-semibold hover:bg-stone-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {emptyMessage && (
              <p className="mt-3 border border-green-800 bg-green-50 px-4 py-3 text-base text-green-900">
                {emptyMessage}
              </p>
            )}

            {emptyCellCount > 0 && !showEmptyPreview && (
              <button
                type="button"
                onClick={() => setShowEmptyPreview(true)}
                className="mt-4 ml-0 block min-h-11 bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900 sm:ml-3 sm:inline-block"
              >
                Handle empty cells
              </button>
            )}

            {emptyCellCount > 0 && showEmptyPreview && (
              <div className="mt-4 border border-amber-800 bg-amber-50 p-4">
                <h3 className="text-base font-semibold">
                  Preview before handling empty cells
                </h3>
                <fieldset className="mt-3">
                  <legend className="text-base font-semibold">
                    What should happen to rows with empty cells?
                  </legend>
                  <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-base">
                    <input
                      type="radio"
                      name="empty-choice"
                      value="leave"
                      checked={emptyChoice === "leave"}
                      onChange={() => setEmptyChoice("leave")}
                      className="h-5 w-5"
                    />
                    Leave them unchanged
                  </label>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base">
                    <input
                      type="radio"
                      name="empty-choice"
                      value="remove"
                      checked={emptyChoice === "remove"}
                      onChange={() => setEmptyChoice("remove")}
                      className="h-5 w-5"
                    />
                    Remove rows with empty cells
                  </label>
                </fieldset>
                <p className="mt-2 text-base">
                  {emptyChoice === "leave"
                    ? `This keeps all ${sheet.rows.length} rows as they are. The ${emptyCellCount} empty ${emptyCellCount === 1 ? "cell stays" : "cells stay"} marked in the table.`
                    : `This will remove ${rowsWithEmptyCells.size} ${rowsWithEmptyCells.size === 1 ? "row" : "rows"}: ${[...rowsWithEmptyCells].map((row) => `row ${row + 1}`).join(", ")}. Rows left after: ${sheet.rows.length - rowsWithEmptyCells.size} of ${sheet.rows.length}.`}{" "}
                  Nothing changes until you apply.
                </p>
                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={applyEmptyChoice}
                    className="min-h-11 bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900"
                  >
                    Apply choice
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEmptyPreview(false)}
                    className="min-h-11 border border-stone-500 bg-white px-5 py-2 font-semibold hover:bg-stone-100"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 border border-green-800 bg-green-50 p-4">
              <h3 className="text-base font-semibold">Download cleaned CSV</h3>
              <p className="mt-1 text-base">
                This downloads the table below as it is now:{" "}
                {sheet.rows.length}{" "}
                {sheet.rows.length === 1 ? "row" : "rows"},{" "}
                {sheet.columns.length} columns, same column names.
                {issueCount > 0
                  ? ` ${issueCount} ${issueCount === 1 ? "issue is" : "issues are"} still in the data, so fix ${issueCount === 1 ? "it" : "them"} above first if you do not want ${issueCount === 1 ? "it" : "them"} in the download.`
                  : " No issues are left in the data."}{" "}
                Your original file is not changed.
              </p>
              <button
                type="button"
                onClick={downloadCleanedCsv}
                className="mt-3 min-h-11 bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900"
              >
                Download cleaned CSV
              </button>
              {downloadMessage && (
                <p className="mt-3 text-base font-semibold text-green-900">
                  {downloadMessage}
                </p>
              )}
            </div>

            <div className="mt-3 overflow-x-auto border border-stone-400 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-green-800 text-white">
                    <th scope="col" className="px-3 py-2 font-semibold">#</th>
                    {sheet.columns.map((column, index) => (
                      <th key={index} scope="col" className="px-3 py-2 font-semibold">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, rowIndex) => (
                    <tr
                      key={rowIndex}
                      className={
                        duplicateOf.has(rowIndex)
                          ? "bg-amber-100"
                          : rowIndex % 2 === 1
                            ? "bg-stone-100"
                            : ""
                      }
                    >
                      <th scope="row" className="px-3 py-2 font-normal text-stone-600">
                        {rowIndex + 1}
                        {duplicateOf.has(rowIndex) && (
                          <span className="block text-xs font-semibold text-amber-900">
                            Duplicate of row {(duplicateOf.get(rowIndex) ?? 0) + 1}
                          </span>
                        )}
                      </th>
                      {sheet.columns.map((_, cellIndex) => {
                        const value = row[cellIndex] ?? "";
                        const isEmpty = value.trim() === "";
                        return (
                          <td
                            key={cellIndex}
                            className={
                              isEmpty
                                ? "border-t border-stone-200 bg-red-100 px-3 py-2"
                                : "border-t border-stone-200 px-3 py-2"
                            }
                          >
                            {isEmpty ? (
                              <span className="text-xs font-semibold text-red-900">
                                Empty
                              </span>
                            ) : (
                              value
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {sheet.rows.length > 20 && issueCount > 0 && (
              <p className="mt-3 text-sm text-stone-700">
                Counts cover all {sheet.rows.length} rows. Marks show only in
                the first 20 rows above.
              </p>
            )}

          </section>
        )}
      </main>

      <footer className="border-t border-stone-300 pt-4 text-sm text-stone-700">
        Runs fully in your browser. Your file is not uploaded anywhere.
      </footer>
    </div>
  );
}
