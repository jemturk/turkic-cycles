// Desktop web: the card grids on Connections and Discover, and the width the other
// tab screens line up with (Chat's two panes, Settings' two columns), so a page's
// right edge falls in the same place whichever tab is open.
//
// Cards are between MIN and MAX wide and there are never more than MAX_COLUMNS, so a
// wide window gets room beside the grid rather than ever-bigger cards.
export const DESKTOP_GRID_GAP = 20;
export const DESKTOP_MIN_CARD_WIDTH = 260;
export const DESKTOP_MAX_CARD_WIDTH = 300;
export const DESKTOP_MAX_COLUMNS = 3;
// Never wider than MAX_COLUMNS of the widest cards: without it a fourth card would
// fit in the space left beside them.
export const DESKTOP_GRID_MAX_WIDTH =
  DESKTOP_MAX_COLUMNS * DESKTOP_MAX_CARD_WIDTH + (DESKTOP_MAX_COLUMNS - 1) * DESKTOP_GRID_GAP;
// Every tab screen's side padding on desktop (px-20).
export const DESKTOP_PAGE_PADDING = 80;

// Columns and card width for the space a grid has. Math.floor matters: a fractional
// card width can be rounded up by the browser, making the cards and gaps a hair wider
// than the row, and flex-wrap then drops the last card onto its own line.
export function desktopGrid(available: number): { columns: number; cardWidth: number; width: number } {
  const space = Math.min(available, DESKTOP_GRID_MAX_WIDTH);
  const columns = Math.min(
    DESKTOP_MAX_COLUMNS,
    Math.max(1, Math.floor((space + DESKTOP_GRID_GAP) / (DESKTOP_MIN_CARD_WIDTH + DESKTOP_GRID_GAP)))
  );
  const fit = space > 0 ? Math.floor((space - DESKTOP_GRID_GAP * (columns - 1)) / columns) : 0;
  const cardWidth = Math.min(DESKTOP_MAX_CARD_WIDTH, fit);
  return { columns, cardWidth, width: columns * cardWidth + (columns - 1) * DESKTOP_GRID_GAP };
}

// The width a desktop tab screen's content should take, given the whole screen's width
// (beside the sidebar): exactly as wide as a full row of the grid's cards.
export function desktopColumnWidth(screenWidth: number): number {
  return desktopGrid(screenWidth - 2 * DESKTOP_PAGE_PADDING).width;
}
