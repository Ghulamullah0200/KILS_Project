import Papa from "papaparse";

export function escapePlainText(input: string): string {
  return input.replace(/[<>]/g, "").trim();
}

export function sanitizeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export function serializeToCsv(rows: Record<string, string | number | boolean | null>[]): string {
  return Papa.unparse(rows, {
    quotes: true,
    newline: "\r\n",
  });
}
