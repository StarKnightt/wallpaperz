// Packs wallpaper cards into the bento grid with explicit positions, so no
// cell is left empty. CSS `grid-auto-flow: dense` can't do this on its own:
// spans were picked by index alone, and when the next card's span didn't fit
// a hole it stayed a hole (most visibly at the end of each grid).

export type Cell = { col: number; row: number; w: number; h: number } // 1-based col/row

type Size = { w: number; h: number }

export const BENTO_COLUMNS = [2, 3, 4] as const // base, sm, lg

export function preferredSize(isPortrait: boolean, index: number, cols: number): Size {
  if (isPortrait) return { w: 1, h: 2 }
  if (cols === 2) return index % 3 === 0 ? { w: 2, h: 1 } : { w: 1, h: 1 }
  if (index % 8 === 0) return { w: 2, h: 2 }
  if (index % 6 === 3) return { w: 2, h: 1 }
  return { w: 1, h: 1 }
}

export function packBento(items: { isPortrait: boolean; index: number }[], cols: number): Cell[] {
  const grid: number[][] = [] // grid[row][col] = item index, -1 = empty
  const rowAt = (r: number) => (grid[r] ??= Array(cols).fill(-1))
  const free = (r: number, c: number, s: Size) => {
    if (c + s.w > cols) return false
    for (let y = r; y < r + s.h; y++) for (let x = c; x < c + s.w; x++) if (rowAt(y)[x] !== -1) return false
    return true
  }
  const cells: Cell[] = []
  let cursor = 0 // first cell (row-major) that may still be empty

  items.forEach((item, i) => {
    while (rowAt(Math.floor(cursor / cols))[cursor % cols] !== -1) cursor++
    const r = Math.floor(cursor / cols)
    const c = cursor % cols
    const want = preferredSize(item.isPortrait, item.index, cols)
    // Largest of the wanted size, a narrower one, then 1x1 (always fits here).
    const size = [want, { w: 1, h: want.h }, { w: 1, h: 1 }].find((s) => free(r, c, s))!
    for (let y = r; y < r + size.h; y++) for (let x = c; x < c + size.w; x++) rowAt(y)[x] = i
    cells.push({ col: c + 1, row: r + 1, w: size.w, h: size.h })
  })

  // Close the ragged bottom: grow a neighbour into each leftover hole.
  for (let changed = true; changed; ) {
    changed = false
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== -1) continue
        // Widen the card on the left if it sits in exactly this row span.
        const left = c > 0 ? grid[r][c - 1] : -1
        if (left !== -1 && cells[left].row - 1 + cells[left].h - 1 === r && canWiden(cells[left], grid)) {
          widen(cells[left], left, grid)
          changed = true
          continue
        }
        // Otherwise stretch the card above down into it.
        const up = r > 0 ? grid[r - 1][c] : -1
        if (up !== -1 && canDeepen(cells[up], grid)) {
          deepen(cells[up], up, grid)
          changed = true
        }
      }
    }
  }
  return cells
}

function canWiden(cell: Cell, grid: number[][]) {
  const x = cell.col - 1 + cell.w
  for (let y = cell.row - 1; y < cell.row - 1 + cell.h; y++) if (grid[y]?.[x] !== -1) return false
  return true
}
function widen(cell: Cell, id: number, grid: number[][]) {
  const x = cell.col - 1 + cell.w
  for (let y = cell.row - 1; y < cell.row - 1 + cell.h; y++) grid[y][x] = id
  cell.w++
}
function canDeepen(cell: Cell, grid: number[][]) {
  const y = cell.row - 1 + cell.h
  if (!grid[y]) return false
  for (let x = cell.col - 1; x < cell.col - 1 + cell.w; x++) if (grid[y][x] !== -1) return false
  return true
}
function deepen(cell: Cell, id: number, grid: number[][]) {
  const y = cell.row - 1 + cell.h
  for (let x = cell.col - 1; x < cell.col - 1 + cell.w; x++) grid[y][x] = id
  cell.h++
}
