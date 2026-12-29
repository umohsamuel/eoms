/** Saves text as a file on the visitor's device. */
export function saveFile(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers only start reading after this turn.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
