/** First, last and the ones around the current page. `null` stands for the pages left out. */
export function pagesToShow(page: number, total: number): (number | null)[] {
  const wanted = [1, page - 1, page, page + 1, total];
  // Near an end, show more on the other side, so the row keeps its width from page to page.
  if (page <= 3) wanted.push(2, 3, 4);
  if (page >= total - 2) wanted.push(total - 1, total - 2, total - 3);
  const pages = [...new Set(wanted)]
    .filter((number) => number >= 1 && number <= total)
    .sort((a, b) => a - b);

  return pages.flatMap((number, index) => {
    const gap = number - (pages[index - 1] ?? 0) - 1;
    // A gap of one page is no shorter than its number.
    if (gap === 1) return [number - 1, number];
    return gap > 1 ? [null, number] : [number];
  });
}
