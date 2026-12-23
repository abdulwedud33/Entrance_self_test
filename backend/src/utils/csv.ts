/** Parses CSV text (quoted fields, "" escapes, CRLF or LF) and keeps the line each row starts on. */
export function parseCsv(text: string): { line: number; cells: string[] }[] {
  const rows: { line: number; cells: string[] }[] = [];
  const src = text.replace(/^\uFEFF/, "");
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;

  const endRow = () => {
    cells.push(cell.trim());
    cell = "";
    if (cells.some((c) => c !== "")) rows.push({ line: rowLine, cells });
    cells = [];
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch === "\n") line++;
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell.trim() === "") {
      cell = "";
      quoted = true;
    } else if (ch === ",") {
      cells.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      endRow();
      rowLine = line;
    } else if (ch !== "\r") cell += ch;
  }
  endRow();
  return rows;
}

/** Reads CSV rows as objects keyed by the lower-case header, or null when required columns are missing. */
export function readCsvTable(text: string, required: string[]): { line: number; row: Record<string, string> }[] | null {
  const [head, ...body] = parseCsv(text);
  const columns = head?.cells.map((c) => c.toLowerCase()) ?? [];
  if (required.some((name) => !columns.includes(name))) return null;
  return body.map(({ line, cells }) => ({
    line,
    row: Object.fromEntries(columns.map((name, i) => [name, cells[i] ?? ""])),
  }));
}

/** Builds CSV text that Excel opens with Amharic letters intact. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const field = (value: string | number | null | undefined) => {
    let text = String(value ?? "");
    // Stop a spreadsheet from running user text as a formula.
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return "\uFEFF" + rows.map((row) => row.map(field).join(",")).join("\r\n");
}
