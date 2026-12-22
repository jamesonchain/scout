/** Saves text as a file from the browser. */
export function downloadText(filename: string, content: string, type = "text/csv;charset=utf-8") {
  // A byte order mark makes Excel read UTF-8 names correctly.
  const blob = new Blob([type.startsWith("text/csv") ? "\uFEFF" : "", content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
