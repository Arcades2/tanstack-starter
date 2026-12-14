// The start of a text on one line, cut at `length` characters with an
// ellipsis: for a list or a page description.
export function excerpt(text: string, length = 160): string {
  const flat = text.replaceAll(/\s+/g, " ").trim();
  return flat.length <= length ? flat : `${flat.slice(0, length - 1)}…`;
}
