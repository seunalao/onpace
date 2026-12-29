// Supabase sends at most 1,000 rows per request, even if there are more.
// A year of daily logging goes past that, and missing rows would make the
// totals wrong. loadAll asks for the first page and how many rows exist,
// then fetches any other pages at the same time.
//
// The query must sort by something unique (such as id) last, so that every
// row lands on exactly one page.

type Page<T, E> = { data: T[] | null; error: E | null; count: number | null };

const PAGE = 1000;

export async function loadAll<T, E>(
  page: (from: number, to: number) => PromiseLike<Page<T, E>>,
): Promise<{ data: T[] | null; error: E | null }> {
  const first = await page(0, PAGE - 1);
  if (first.error || !first.data) return { data: null, error: first.error };

  // The page size Supabase really used, in case its limit is set lower.
  const size = first.data.length;
  const total = first.count ?? size;
  if (size === 0 || total <= size) return { data: first.data, error: null };

  const rest = await Promise.all(
    Array.from({ length: Math.ceil(total / size) - 1 }, (_, i) =>
      page((i + 1) * size, (i + 2) * size - 1),
    ),
  );
  const rows = [...first.data];
  for (const r of rest) {
    // Half the rows would give wrong totals, so it is all or nothing.
    if (r.error || !r.data) return { data: null, error: r.error };
    rows.push(...r.data);
  }
  return { data: rows, error: null };
}
