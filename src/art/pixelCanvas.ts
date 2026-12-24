export interface PixelCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
}

export function createPixelCanvas(w: number, h: number): PixelCanvas {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx, w, h };
}

export function px(pc: PixelCanvas, x: number, y: number, color: string, w = 1, h = 1): void {
  pc.ctx.fillStyle = color;
  pc.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawGrid(
  pc: PixelCanvas,
  grid: string[],
  palette: Record<string, string>,
  ox = 0,
  oy = 0,
): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (color) {
        pc.ctx.fillStyle = color;
        pc.ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
}

export function drawCircle(
  pc: PixelCanvas,
  cx: number,
  cy: number,
  r: number,
  color: string,
): void {
  pc.ctx.fillStyle = color;
  const r2 = r * r;
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        pc.ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export function drawEllipse(
  pc: PixelCanvas,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
): void {
  pc.ctx.fillStyle = color;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) {
        pc.ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export function autoOutline(pc: PixelCanvas, outlineColor: string): void {
  const { ctx, w, h } = pc;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const toOutline: Array<[number, number]> = [];
  const alphaAt = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return d[(y * w + x) * 4 + 3];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (alphaAt(x, y) > 0) continue;
      if (
        alphaAt(x - 1, y) > 0 ||
        alphaAt(x + 1, y) > 0 ||
        alphaAt(x, y - 1) > 0 ||
        alphaAt(x, y + 1) > 0
      ) {
        toOutline.push([x, y]);
      }
    }
  }
  ctx.fillStyle = outlineColor;
  for (const [x, y] of toOutline) {
    ctx.fillRect(x, y, 1, 1);
  }
}

export function toDataUrl(pc: PixelCanvas): string {
  return pc.canvas.toDataURL('image/png');
}

export function registerTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  canvas: HTMLCanvasElement,
): void {
  if (textures.exists(key)) return;
  textures.addCanvas(key, canvas);
}
