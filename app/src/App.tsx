import { useRef, useState } from "react";
import Papa from "papaparse";

// Day 2: upload a CSV, parse it in the browser, preview the first 20 rows.
// Duplicate and empty-cell checks come in the next slices.

type Sheet = {
  fileName: string;
  columns: string[];
  rows: string[][];
};

export default function App() {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setSheet(null);
      setError("That is not a .csv file. Pick a CSV file and try again.");
      return;
    }

    Papa.parse<string[]>(file, {
      skipEmptyLines: "greedy",
      complete: (result) => {
        const [header, ...rows] = result.data;
        if (!header || header.length === 0) {
          setSheet(null);
          setError("This file looks empty. There is no header row to read.");
          return;
        }
        setSheet({ fileName: file.name, columns: header, rows });
      },
      error: () => {
        setSheet(null);
        setError("Could not read that file. Check it is a plain CSV and try again.");
      },
    });
  }

  const previewRows = sheet ? sheet.rows.slice(0, 20) : [];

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
            onChange={(event) => handleFile(event.target.files?.[0])}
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
          <p role="alert" className="mt-4 border border-red-800 bg-red-50 px-4 py-3 text-base text-red-900">
            {error}
          </p>
        )}

        {sheet && (
          <section className="mt-6" aria-label="CSV preview">
            <h2 className="text-lg font-semibold">{sheet.fileName}</h2>
            <p className="mt-1 text-sm text-stone-700">
              {sheet.rows.length} rows, {sheet.columns.length} columns.
              {sheet.rows.length > 20
                ? " Showing the first 20 rows."
                : " Showing all rows."}
            </p>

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
                    <tr key={rowIndex} className={rowIndex % 2 === 1 ? "bg-stone-100" : ""}>
                      <th scope="row" className="px-3 py-2 font-normal text-stone-600">
                        {rowIndex + 1}
                      </th>
                      {sheet.columns.map((_, cellIndex) => (
                        <td key={cellIndex} className="border-t border-stone-200 px-3 py-2">
                          {row[cellIndex] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {sheet.rows.length === 0 && (
              <p className="mt-3 text-base">
                Only the header row is in this file. There are no data rows to check.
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
