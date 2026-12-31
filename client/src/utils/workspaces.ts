export type Bookmark = { id: string; name: string };
const key = 'graph-architect.bookmarks.v1';
export function bookmarks(): Bookmark[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(saved)
      ? saved
          .filter(
            (b) =>
              typeof b?.name === 'string' &&
              typeof b.id === 'string' &&
              /^[\w-]+$/.test(b.id),
          )
          .slice(0, 50)
      : [];
  } catch {
    return [];
  }
}
export function saveBookmarks(list: Bookmark[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function canvasPath(link: string, origin: string) {
  try {
    const url = new URL(link.trim(), origin);
    if (url.origin === origin && /^\/canvas\/[\w-]+\/?$/.test(url.pathname))
      return url.pathname;
  } catch {}
  return null;
}
