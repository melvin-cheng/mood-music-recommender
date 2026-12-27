import type { Entry } from '../types';

// Splits entries into rows where every item has the same height and photos keep
// their original shape.

export const PHOTO_GAP = 16;
const CAPTION_RATIO = 1.2663; // width / height of a caption-only entry in the design
const MOBILE_CAPTION_HEIGHT = 120;

export interface PhotoRow {
  height: number;
  items: { entry: Entry; width: number }[];
}

export const isMobileGrid = (gridWidth: number) => gridWidth < 600;

function ratioOf(entry: Entry): number {
  if (!entry.image_path) return CAPTION_RATIO;
  if (!entry.image_width || !entry.image_height) return 1;
  return entry.image_width / entry.image_height;
}

export function buildPhotoRows(entries: Entry[], gridWidth: number): PhotoRow[] {
  const mobile = isMobileGrid(gridWidth);
  const idealHeight = mobile ? 150 : gridWidth < 900 ? 220 : 300;
  const maxHeight = mobile ? 320 : 400;

  // Lays out entries[start..end) as one row, and scores how far it is from ideal.
  function layOut(start: number, end: number): { row: PhotoRow; cost: number } | null {
    const group = entries.slice(start, end);

    // On phones, a caption-only entry gets a full-width row to itself.
    if (mobile && group.some((entry) => !entry.image_path)) {
      if (group.length > 1) return null;
      return { row: { height: MOBILE_CAPTION_HEIGHT, items: [{ entry: group[0], width: gridWidth }] }, cost: 0 };
    }

    const ratios = group.map(ratioOf);
    const photoWidth = gridWidth - PHOTO_GAP * (group.length - 1);
    const fullHeight = photoWidth / ratios.reduce((sum, ratio) => sum + ratio, 0);
    const height = Math.min(fullHeight, maxHeight);
    // The last row may stop short of the right edge, so it is not penalised for that.
    const scored = end === entries.length ? height : fullHeight;
    return {
      row: { height, items: group.map((entry, i) => ({ entry, width: height * ratios[i] })) },
      cost: (scored - idealHeight) ** 2,
    };
  }

  // best[i] is the cheapest way to lay out the first i entries.
  const best: { cost: number; from: number; row: PhotoRow | null }[] = [{ cost: 0, from: 0, row: null }];
  for (let end = 1; end <= entries.length; end++) {
    best[end] = { cost: Infinity, from: 0, row: null };
    for (let start = Math.max(0, end - 8); start < end; start++) {
      const option = layOut(start, end);
      if (option && best[start].cost + option.cost < best[end].cost) {
        best[end] = { cost: best[start].cost + option.cost, from: start, row: option.row };
      }
    }
  }

  const rows: PhotoRow[] = [];
  for (let i = entries.length; i > 0; i = best[i].from) rows.unshift(best[i].row!);
  return rows;
}
