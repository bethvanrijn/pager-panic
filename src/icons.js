const strokes = {
  volume:
    '<path d="M3 9h4l5-4v14l-5-4H3zM16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4v3c0 3 2 4 5 4m7-7h4v3c0 3-2 4-5 4m-3 1v5m-4 2h8"/>',
  play: '<path fill="currentColor" stroke="none" d="M5 2v20l16-10z"/>',
  pause:
    '<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
  bolt: '<path fill="currentColor" stroke="none" d="M12 1 3 14h7l-1 9 12-15h-8l2-7z"/>',
  book: '<path d="M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v14"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  move: '<path d="m3 12 4-4m-4 4 4 4m14-4-4-4m4 4-4 4M3 12h18"/>',
};
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="round">' +
  (strokes[name] || "") +
  "</svg>";
export function mountIcons(root = document) {
  for (const el of root.querySelectorAll("i[data-icon]"))
    el.innerHTML = icon(el.dataset.icon);
}
