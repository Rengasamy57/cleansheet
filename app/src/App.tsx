// Day 1: project scaffold. CSV upload and checks come in the next slices.
const checks = [
  "Duplicate rows, highlighted in the preview table",
  "Empty cells, counted and highlighted",
  "Total rows, columns and issue counts",
  "Cleaned CSV download, column names kept as they are",
];

export default function App() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-8">
      <header className="border-b-2 border-green-800 pb-4">
        <h1 className="text-3xl font-bold text-green-900">CleanSheet</h1>
        <p className="mt-1 text-base">
          Check a CSV file for duplicate rows and empty cells before you use it.
        </p>
      </header>

      <main className="flex-1 py-6">
        <h2 className="text-lg font-semibold">What it will check</h2>
        <ul className="mt-3 divide-y divide-stone-300 border-y border-stone-300 bg-white">
          {checks.map((check) => (
            <li key={check} className="px-4 py-3 text-base">
              {check}
            </li>
          ))}
        </ul>

        <p className="mt-6 text-base">
          Try the sample file first. It has one duplicate row and one empty
          cell, so you can see what the checks should catch.
        </p>
        <a
          href="/example.csv"
          download
          className="mt-3 inline-flex min-h-11 items-center bg-green-800 px-5 py-2 font-semibold text-white hover:bg-green-900"
        >
          Download example.csv
        </a>
      </main>

      <footer className="border-t border-stone-300 pt-4 text-sm text-stone-700">
        Runs fully in your browser. Your file is not uploaded anywhere.
      </footer>
    </div>
  );
}
