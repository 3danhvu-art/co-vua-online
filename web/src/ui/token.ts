/** Màu của một token CSS lúc này, cho chỗ không nhận var() (thuộc tính SVG của mũi tên react-chessboard). */
export function tokenColor(name: `--${string}`, fallback: string, root: HTMLElement = document.documentElement): string {
  return getComputedStyle(root).getPropertyValue(name).trim() || fallback;
}
