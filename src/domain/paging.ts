export interface Page<T> {
  items: T[];
  page: number;
  pages: number;
  total: number;
  start: number;
  end: number;
}

export function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / pageSize) || 1);
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const startIndex = (current - 1) * pageSize;
  const slice = items.slice(startIndex, startIndex + pageSize);
  return {
    items: slice,
    page: current,
    pages,
    total,
    start: total === 0 ? 0 : startIndex + 1,
    end: startIndex + slice.length,
  };
}
