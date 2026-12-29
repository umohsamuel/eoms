type Value = string | number | null;

/** A spreadsheet runs text that starts with one of these as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;

function cell(value: Value): string {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Comma-separated values, as described in RFC 4180. */
export const toCsv = (rows: Value[][]): string =>
  rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("");
