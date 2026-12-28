export type BoardLayout = {
  pitch: number;
  columns: number;
  rows: number;
  offsetY: number;
};

const MIN_PITCH = 5;

function span(columns: number, groups: number, index: number): { start: number; width: number } {
  const start = Math.round((index * columns) / groups);
  const end = Math.round(((index + 1) * columns) / groups);
  return { start, width: Math.max(1, end - start - (index < groups - 1 ? 1 : 0)) };
}

export function layoutBoard(
  arrangements: number[][],
  width: number,
  height: number,
  maxPitch: number,
): BoardLayout {
  for (let columns = Math.max(1, Math.ceil(width / maxPitch)); ; columns += 1) {
    const pitch = width / columns;
    const rows = Math.max(1, Math.floor(height / pitch));
    const fits = arrangements.every((sizes) =>
      sizes.every(
        (size, index) =>
          columns >= sizes.length * 2 &&
          Math.ceil(size / span(columns, sizes.length, index).width) <= rows,
      ),
    );
    if (fits || pitch <= MIN_PITCH) {
      return { pitch, columns, rows, offsetY: height - rows * pitch };
    }
  }
}

export function discPosition(
  layout: BoardLayout,
  groups: number,
  group: number,
  index: number,
): { x: number; y: number } {
  const { start, width } = span(layout.columns, groups, group);
  const column = start + (index % width);
  const row = layout.rows - 1 - Math.floor(index / width);
  return {
    x: (column + 0.5) * layout.pitch,
    y: layout.offsetY + (row + 0.5) * layout.pitch,
  };
}

export function groupEdges(layout: BoardLayout, groups: number): { left: number; width: number }[] {
  return Array.from({ length: groups }, (_, index) => {
    const { start, width } = span(layout.columns, groups, index);
    return { left: start * layout.pitch, width: width * layout.pitch };
  });
}
