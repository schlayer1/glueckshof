import { createPixelCanvas, drawCircle, drawEllipse, px, registerTexture } from './pixelCanvas';

// Palette calibrated directly to cozy_farm_tileset_v1 for seamless visual harmony
const OUT = '#2b1e24';
const SHADOW = 'rgba(28, 22, 26, 0.28)';

const iconDataUrls = new Map<string, string>();

export function getCustomIconUrl(id: string): string | undefined {
  return iconDataUrls.get(id);
}

function storeCustomIcon(id: string, canvas: HTMLCanvasElement, textures: Phaser.Textures.TextureManager, alsoTexture = true): void {
  iconDataUrls.set(id, canvas.toDataURL('image/png'));
  if (alsoTexture) {
    registerTexture(textures, id, canvas);
  }
}

function addOutline(pc: ReturnType<typeof createPixelCanvas>, color = OUT): void {
  const { ctx, w, h } = pc;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const pts: Array<[number, number]> = [];
  const a = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (a(x, y) > 0) continue;
      if (a(x - 1, y) > 0 || a(x + 1, y) > 0 || a(x, y - 1) > 0 || a(x, y + 1) > 0) {
        pts.push([x, y]);
      }
    }
  }
  ctx.fillStyle = color;
  for (const [x, y] of pts) ctx.fillRect(x, y, 1, 1);
}

// ---------------------------------------------------------------------------
// 1. BIBO (Hedgehog Gardener, 32x32)
// ---------------------------------------------------------------------------
function makeBiboFrame(variant: 'idle0' | 'idle1' | 'blink' | 'wave'): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const bob = variant === 'idle1' ? 1 : 0;
  const body = createPixelCanvas(32, 32);

  drawEllipse(body, 16, 17 + bob, 9.2, 8.2, '#4c2c22');
  drawEllipse(body, 16, 16 + bob, 8.5, 7.3, '#6e4231');
  drawEllipse(body, 16, 15 + bob, 7.2, 5.8, '#8a5640');
  for (const [qx, qy] of [[6, 15], [5, 18], [6, 21], [24, 15], [25, 18], [24, 21]]) {
    px(body, qx, qy + bob, '#5a3529', 2, 2);
  }

  drawEllipse(body, 16, 18 + bob, 6.2, 4.8, '#e8c49e');
  drawEllipse(body, 16, 17.5 + bob, 5.4, 3.8, '#f5d7b5');
  px(body, 13, 13 + bob, '#b0785b', 6, 1);

  if (variant === 'blink') {
    px(body, 12, 18 + bob, OUT, 2, 1);
    px(body, 18, 18 + bob, OUT, 2, 1);
  } else {
    px(body, 12, 16 + bob, OUT, 2, 3);
    px(body, 18, 16 + bob, OUT, 2, 3);
    px(body, 12, 16 + bob, '#ffffff', 1, 1);
    px(body, 18, 16 + bob, '#ffffff', 1, 1);
  }

  px(body, 10, 19 + bob, '#ed8d93', 2, 1);
  px(body, 20, 19 + bob, '#ed8d93', 2, 1);
  px(body, 15, 18 + bob, '#3b2422', 2, 2);
  px(body, 15, 18 + bob, '#85645e', 1, 1);
  px(body, 14, 20 + bob, '#6e4231', 4, 1);

  drawEllipse(body, 16, 11.5 + bob, 9.8, 2.6, '#b8832c');
  drawEllipse(body, 16, 10.8 + bob, 9.0, 2.2, '#f0cc5c');
  px(body, 10, 6 + bob, '#e8bc48', 12, 5);
  px(body, 11, 5 + bob, '#fff09c', 10, 2);
  px(body, 10, 9 + bob, '#c94c4c', 12, 2);
  px(body, 12, 9 + bob, '#eb7171', 5, 1);

  px(body, 11, 22 + bob, '#f5ebd6', 10, 3);
  px(body, 11, 23 + bob, '#3d6fb8', 10, 5);
  px(body, 12, 22 + bob, '#4e86d4', 2, 2);
  px(body, 18, 22 + bob, '#4e86d4', 2, 2);
  px(body, 11, 25 + bob, '#2e5594', 10, 3);
  px(body, 12, 23 + bob, '#f7ce54', 1, 1);
  px(body, 19, 23 + bob, '#f7ce54', 1, 1);
  px(body, 11, 28, '#5c3828', 4, 2);
  px(body, 17, 28, '#5c3828', 4, 2);
  px(body, 12, 28, '#7a4d38', 2, 1);
  px(body, 18, 28, '#7a4d38', 2, 1);

  if (variant === 'wave') {
    px(body, 7, 19 + bob, '#f5d7b5', 3, 4);
    px(body, 22, 23 + bob, '#f5d7b5', 3, 3);
  } else {
    px(body, 8, 23 + bob, '#f5d7b5', 3, 3);
    px(body, 21, 22 + bob, '#f5d7b5', 3, 3);
    px(body, 23, 19 + bob, '#d4dce0', 3, 3);
    px(body, 24, 18 + bob, '#ffffff', 1, 2);
    px(body, 24, 22 + bob, '#8c5a3c', 1, 3);
  }

  addOutline(body, OUT);
  drawEllipse(pc, 16, 29.5, 7.5, 2.2, SHADOW);
  pc.ctx.drawImage(body.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 2. BRUMM (Carpenter Brown Bear, 32x32)
// ---------------------------------------------------------------------------
function makeBrummFrame(variant: 'idle0' | 'idle1' | 'blink' | 'wave'): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const bob = variant === 'idle1' ? 1 : 0;
  const body = createPixelCanvas(32, 32);

  // Round bear ears
  drawCircle(body, 9, 8 + bob, 3.2, '#6b402a');
  drawCircle(body, 23, 8 + bob, 3.2, '#6b402a');
  drawCircle(body, 9, 8 + bob, 1.8, '#b57b56');
  drawCircle(body, 23, 8 + bob, 1.8, '#b57b56');

  // Bear head
  drawEllipse(body, 16, 13 + bob, 8.2, 6.8, '#6e422b');
  drawEllipse(body, 16, 12.2 + bob, 7.2, 5.6, '#875438');
  // Wooden pencil tucked behind ear
  px(body, 22, 10 + bob, '#f5c242', 4, 2);
  px(body, 25, 10 + bob, '#ed8c96', 1, 2);

  // Warm snout muzzle
  drawEllipse(body, 16, 15.5 + bob, 4.4, 3.2, '#cfa078');
  px(body, 14, 14 + bob, '#3b2422', 4, 2);
  px(body, 15, 14 + bob, '#785a56', 1, 1);
  px(body, 14, 17 + bob, '#4c2c20', 4, 1);

  if (variant === 'blink') {
    px(body, 11, 12 + bob, OUT, 2, 1);
    px(body, 19, 12 + bob, OUT, 2, 1);
  } else {
    px(body, 11, 11 + bob, OUT, 2, 2);
    px(body, 19, 11 + bob, OUT, 2, 2);
    px(body, 11, 11 + bob, '#ffffff', 1, 1);
    px(body, 19, 11 + bob, '#ffffff', 1, 1);
  }

  // Broad cozy body with cloth work apron
  drawEllipse(body, 16, 23 + bob, 8.8, 6.2, '#6e422b');
  px(body, 10, 19 + bob, '#d4b48a', 12, 9);
  px(body, 10, 20 + bob, '#e8cfa9', 10, 7);
  px(body, 11, 18 + bob, '#9e7850', 2, 3);
  px(body, 19, 18 + bob, '#9e7850', 2, 3);
  px(body, 13, 22 + bob, '#b88f64', 6, 3); // apron pocket

  // Feet
  px(body, 10, 28, '#4f2f1f', 5, 2);
  px(body, 17, 28, '#4f2f1f', 5, 2);

  // Arms + little carpenter hammer
  if (variant === 'wave') {
    px(body, 5, 16 + bob, '#784830', 4, 5);
    px(body, 23, 21 + bob, '#784830', 4, 5);
  } else {
    px(body, 5, 21 + bob, '#784830', 4, 5);
    px(body, 23, 20 + bob, '#784830', 4, 5);
    px(body, 25, 15 + bob, '#c78c5c', 2, 6);
    px(body, 23, 13 + bob, '#adb8c2', 6, 3);
    px(body, 24, 13 + bob, '#e4edf5', 3, 1);
  }

  addOutline(body, OUT);
  drawEllipse(pc, 16, 29.8, 9.2, 2.4, SHADOW);
  pc.ctx.drawImage(body.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 3. FRIDA (Badger Baker, 32x32)
// ---------------------------------------------------------------------------
function makeFridaFrame(variant: 'idle0' | 'idle1' | 'blink' | 'wave'): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const bob = variant === 'idle1' ? 1 : 0;
  const body = createPixelCanvas(32, 32);

  // Tall puffy white chef hat!
  drawEllipse(body, 16, 6 + bob, 6.8, 3.6, '#f7f3eb');
  drawEllipse(body, 13, 5 + bob, 3.2, 3.0, '#ffffff');
  drawEllipse(body, 19, 5 + bob, 3.2, 3.0, '#ffffff');
  px(body, 11, 8 + bob, '#dcd5c7', 10, 3);
  px(body, 11, 8 + bob, '#ffffff', 10, 1);

  // Badger head (white center, bold charcoal eye stripes!)
  drawEllipse(body, 16, 14 + bob, 7.6, 5.4, '#f2ede4');
  px(body, 10, 10 + bob, '#38343d', 4, 6);
  px(body, 18, 10 + bob, '#38343d', 4, 6);
  px(body, 11, 16 + bob, '#f2ede4', 10, 3);
  // Ears
  px(body, 8, 9 + bob, '#38343d', 3, 3);
  px(body, 21, 9 + bob, '#38343d', 3, 3);
  px(body, 9, 9 + bob, '#f2ede4', 1, 1);
  px(body, 22, 9 + bob, '#f2ede4', 1, 1);

  if (variant === 'blink') {
    px(body, 12, 13 + bob, '#ffffff', 2, 1);
    px(body, 18, 13 + bob, '#ffffff', 2, 1);
  } else {
    px(body, 12, 12 + bob, '#1c1820', 2, 3);
    px(body, 18, 12 + bob, '#1c1820', 2, 3);
    px(body, 12, 12 + bob, '#ffffff', 1, 1);
    px(body, 18, 12 + bob, '#ffffff', 1, 1);
  }
  px(body, 15, 15 + bob, '#2b1e24', 2, 2);
  px(body, 10, 15 + bob, '#f294a4', 2, 1);
  px(body, 20, 15 + bob, '#f294a4', 2, 1);

  // Cozy floral baking apron
  px(body, 10, 19 + bob, '#38343d', 12, 9);
  px(body, 11, 19 + bob, '#fff6e6', 10, 9);
  px(body, 11, 21 + bob, '#e87690', 10, 2);
  px(body, 13, 24 + bob, '#f5c242', 2, 2);
  px(body, 18, 25 + bob, '#6eb870', 2, 2);
  px(body, 11, 28, '#4a3531', 4, 2);
  px(body, 17, 28, '#4a3531', 4, 2);

  if (variant === 'wave') {
    px(body, 6, 17 + bob, '#f2ede4', 4, 4);
    px(body, 22, 21 + bob, '#f2ede4', 4, 4);
  } else {
    px(body, 7, 21 + bob, '#f2ede4', 3, 4);
    px(body, 22, 20 + bob, '#f2ede4', 3, 4);
    // tiny wooden spoon
    px(body, 24, 15 + bob, '#c78c5c', 2, 6);
    drawEllipse(body, 25, 14 + bob, 2.2, 2.5, '#e3b07d');
  }

  addOutline(body, OUT);
  drawEllipse(pc, 16, 29.8, 8.0, 2.2, SHADOW);
  pc.ctx.drawImage(body.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 4. ANIMAL PORTRAITS (Mila, Lotta, Quaki, Zauberbaum)
// ---------------------------------------------------------------------------
function makeMilaPortrait(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const p = createPixelCanvas(32, 32);
  drawEllipse(p, 16, 19, 9.5, 8.5, '#fff4dc');
  drawEllipse(p, 16, 17, 8, 6.5, '#ffffff');
  // Red comb
  drawCircle(p, 13, 9, 2.6, '#e04646');
  drawCircle(p, 16, 7.5, 3, '#e04646');
  drawCircle(p, 19, 9, 2.6, '#e04646');
  // Eyes, beak, rosy cheeks
  px(p, 11, 16, OUT, 2, 3);
  px(p, 19, 16, OUT, 2, 3);
  px(p, 11, 16, '#ffffff', 1, 1);
  px(p, 19, 16, '#ffffff', 1, 1);
  px(p, 14, 19, '#f5a836', 4, 3);
  px(p, 15, 20, '#d97818', 2, 2);
  px(p, 9, 20, '#f294a4', 2, 2);
  px(p, 21, 20, '#f294a4', 2, 2);
  addOutline(p, OUT);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

function makeLottaPortrait(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const p = createPixelCanvas(32, 32);
  // Fluffy white wool cloud
  drawEllipse(p, 16, 16, 11, 10, '#ebe6dc');
  drawEllipse(p, 10, 12, 5, 4.5, '#ffffff');
  drawEllipse(p, 22, 12, 5, 4.5, '#ffffff');
  drawEllipse(p, 16, 9, 6, 4.5, '#ffffff');
  // Soft face
  drawEllipse(p, 16, 19, 6.8, 5.6, '#5c5056');
  drawEllipse(p, 16, 18.5, 6, 4.8, '#73656c');
  px(p, 12, 17, '#ffffff', 2, 2);
  px(p, 18, 17, '#ffffff', 2, 2);
  px(p, 13, 17, OUT, 1, 2);
  px(p, 19, 17, OUT, 1, 2);
  px(p, 15, 20, '#f294a4', 2, 2);
  // Flower bow on ear!
  drawCircle(p, 22, 12, 3, '#f27c92');
  drawCircle(p, 22, 12, 1.4, '#ffe478');
  addOutline(p, OUT);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

function makeQuakiPortrait(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const p = createPixelCanvas(32, 32);
  // Green round frog head
  drawEllipse(p, 16, 19, 9.5, 7.2, '#4ba843');
  drawEllipse(p, 16, 17.5, 8.2, 5.6, '#69cc5a');
  drawEllipse(p, 16, 22, 6.2, 3.2, '#c8f0a8');
  // Big cheerful frog eyes
  drawCircle(p, 11, 12, 3.5, '#69cc5a');
  drawCircle(p, 21, 12, 3.5, '#69cc5a');
  drawCircle(p, 11, 12, 2.2, '#ffffff');
  drawCircle(p, 21, 12, 2.2, '#ffffff');
  px(p, 10, 11, OUT, 2, 2);
  px(p, 20, 11, OUT, 2, 2);
  // Lily-pad hat!
  drawEllipse(p, 16, 8, 6.5, 2.8, '#2d7a31');
  drawEllipse(p, 16, 7.5, 5.2, 2.0, '#56b84f');
  // Smile
  px(p, 13, 19, OUT, 6, 1);
  addOutline(p, OUT);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 5. ALTER ZAUBERBAUM (96x112)
// ---------------------------------------------------------------------------
function makeZauberbaum(blooming: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(96, 112);
  const tree = createPixelCanvas(96, 112);

  drawEllipse(tree, 48, 96, 24, 8, '#4a2f22');
  px(tree, 30, 56, '#4d3124', 36, 40);
  px(tree, 34, 56, '#6e4733', 28, 38);
  px(tree, 38, 56, '#875940', 18, 36);
  px(tree, 40, 58, '#a16e4e', 8, 32);

  for (const rx of [28, 36, 52, 60]) {
    px(tree, rx, 86, '#5c3a2a', 8, 12);
    px(tree, rx + 2, 87, '#7d523c', 4, 8);
  }
  for (const [bx, by, bh] of [[35, 62, 18], [58, 60, 22], [32, 74, 14], [61, 76, 10]]) {
    px(tree, bx, by, '#3f261b', 2, bh);
  }
  drawEllipse(tree, 32, 92, 6, 3, blooming ? '#4ea344' : '#6c7d6b');
  drawEllipse(tree, 64, 93, 7, 3, blooming ? '#4ea344' : '#6c7d6b');

  if (blooming) {
    drawEllipse(tree, 40, 74, 3.2, 2.5, OUT);
    drawEllipse(tree, 56, 74, 3.2, 2.5, OUT);
    px(tree, 39, 73, '#fff6b0', 2, 2);
    px(tree, 55, 73, '#fff6b0', 2, 2);
    px(tree, 35, 78, '#f0899d', 4, 2);
    px(tree, 57, 78, '#f0899d', 4, 2);
    px(tree, 43, 81, OUT, 10, 2);
    px(tree, 45, 83, OUT, 6, 1);
  } else {
    px(tree, 36, 74, OUT, 7, 2);
    px(tree, 37, 76, OUT, 5, 1);
    px(tree, 53, 74, OUT, 7, 2);
    px(tree, 54, 76, OUT, 5, 1);
    px(tree, 45, 80, OUT, 6, 2);
  }

  const sh = blooming ? '#b83c6b' : '#4a525c';
  const md = blooming ? '#e86694' : '#6d7782';
  const lt = blooming ? '#ff99ba' : '#8c96a0';
  const hi = blooming ? '#ffd4e2' : '#aeb8c2';

  const blobs: Array<[number, number, number, number]> = [
    [48, 36, 38, 28], [22, 42, 18, 16], [74, 42, 18, 16],
    [32, 24, 20, 16], [64, 24, 20, 16], [48, 18, 22, 14],
  ];
  for (const [cx, cy, rx, ry] of blobs) drawEllipse(tree, cx, cy + 3, rx, ry, sh);
  for (const [cx, cy, rx, ry] of blobs) drawEllipse(tree, cx, cy, rx - 2, ry - 2, md);
  for (const [cx, cy, rx, ry] of blobs) drawEllipse(tree, cx - 2, cy - 3, rx - 7, ry - 6, lt);
  drawEllipse(tree, 40, 19, 18, 9, hi);
  drawEllipse(tree, 62, 24, 12, 7, hi);
  drawEllipse(tree, 26, 34, 10, 6, hi);

  if (blooming) {
    for (const [fx, fy] of [
      [20, 38], [32, 18], [46, 12], [62, 18], [74, 36],
      [28, 48], [42, 34], [56, 36], [66, 46], [48, 46],
      [34, 30], [54, 26], [16, 48], [78, 46],
    ]) {
      px(tree, fx, fy, '#fffbe0', 4, 4);
      px(tree, fx + 1, fy + 1, '#f7b93e', 2, 2);
    }
  } else {
    for (const [mx, my] of [[24, 30], [42, 20], [58, 32], [70, 42], [32, 46]]) {
      px(tree, mx, my, '#7f9982', 6, 3);
      px(tree, mx + 1, my, '#9bb89e', 4, 1);
    }
  }

  addOutline(tree, OUT);
  drawEllipse(pc, 48, 99, 32, 10, SHADOW);
  pc.ctx.drawImage(tree.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 6. INTERIOR TILES & FURNITURE (Wohnhaus + Tierstall + Werkstatt + Backstube)
// ---------------------------------------------------------------------------
function makeInteriorPlank(variant: number): HTMLCanvasElement {
  const pc = createPixelCanvas(16, 16);
  const shades = ['#d6a16e', '#c99361', '#deaa78', '#c28b5b'];
  px(pc, 0, 0, shades[variant % 4], 16, 16);
  for (const y of [0, 4, 8, 12]) {
    px(pc, 0, y, '#8f5e39', 16, 1);
    px(pc, 0, y + 1, '#eab986', 16, 1);
  }
  const seam = (variant * 5 + 3) % 14;
  px(pc, seam, 0, '#8f5e39', 1, 4);
  px(pc, (seam + 7) % 15, 4, '#8f5e39', 1, 4);
  px(pc, (seam + 3) % 15, 8, '#8f5e39', 1, 4);
  px(pc, (seam + 11) % 15, 12, '#8f5e39', 1, 4);
  return pc.canvas;
}

function makeInteriorWall(row: 'top' | 'mid' | 'base'): HTMLCanvasElement {
  const pc = createPixelCanvas(16, 16);
  if (row === 'top') {
    px(pc, 0, 0, '#6e452d', 16, 4);
    px(pc, 0, 4, '#f2e0ba', 16, 12);
    px(pc, 0, 5, '#e8d0a2', 2, 11);
    px(pc, 8, 5, '#e8d0a2', 2, 11);
  } else if (row === 'mid') {
    px(pc, 0, 0, '#f2e0ba', 16, 16);
    px(pc, 0, 0, '#e8d0a2', 2, 16);
    px(pc, 8, 0, '#e8d0a2', 2, 16);
  } else {
    px(pc, 0, 0, '#9e6840', 16, 2);
    px(pc, 0, 2, '#c78c5c', 16, 10);
    for (let x = 0; x < 16; x += 4) px(pc, x, 2, '#8f5c37', 1, 10);
    px(pc, 0, 12, '#5e3824', 16, 4);
  }
  return pc.canvas;
}

function makeFireplace(): HTMLCanvasElement {
  const pc = createPixelCanvas(48, 46);
  const fp = createPixelCanvas(48, 46);
  px(fp, 12, 2, '#a3564c', 24, 18);
  for (let y = 4; y < 18; y += 4) {
    px(fp, 12, y, '#7d3e37', 24, 1);
    px(fp, y % 8 === 0 ? 18 : 24, y, '#7d3e37', 1, 4);
  }
  px(fp, 4, 18, '#6e452d', 40, 5);
  px(fp, 5, 19, '#a66e46', 38, 3);
  px(fp, 6, 23, '#9aa0a8', 36, 19);
  px(fp, 8, 24, '#b8bec7', 8, 17);
  px(fp, 32, 24, '#b8bec7', 8, 17);
  px(fp, 16, 25, '#2b1e24', 16, 15);
  px(fp, 18, 24, '#2b1e24', 12, 2);
  px(fp, 4, 40, '#7c828c', 40, 4);
  px(fp, 6, 40, '#a9b0ba', 36, 2);
  px(fp, 10, 14, '#fff7dc', 3, 4);
  px(fp, 11, 12, '#ffcf45', 1, 2);
  px(fp, 34, 14, '#b85c42', 5, 4);
  px(fp, 33, 11, '#58b34e', 7, 4);
  addOutline(fp, OUT);
  drawEllipse(pc, 24, 44, 21, 3, SHADOW);
  pc.ctx.drawImage(fp.canvas, 0, 0);
  return pc.canvas;
}

function makeCozyBed(): HTMLCanvasElement {
  const pc = createPixelCanvas(36, 48);
  const bed = createPixelCanvas(36, 48);
  px(bed, 3, 3, '#6e432d', 30, 9);
  px(bed, 5, 5, '#9e6840', 26, 6);
  px(bed, 3, 2, '#b88256', 4, 4);
  px(bed, 29, 2, '#b88256', 4, 4);
  px(bed, 3, 10, '#6e432d', 30, 34);
  px(bed, 5, 11, '#f7ebd4', 26, 30);
  drawEllipse(bed, 18, 16, 10, 4.5, '#fff9ee');
  px(bed, 10, 17, '#e3d5be', 16, 2);
  px(bed, 5, 20, '#c94c5b', 26, 20);
  px(bed, 5, 20, '#f5d264', 9, 9);
  px(bed, 22, 20, '#5a94c9', 9, 9);
  px(bed, 14, 29, '#72b87e', 8, 10);
  px(bed, 5, 19, '#fff9ee', 26, 3);
  px(bed, 3, 40, '#6e432d', 30, 5);
  px(bed, 5, 41, '#9e6840', 26, 3);
  addOutline(bed, OUT);
  drawEllipse(pc, 18, 45.5, 16, 2.5, SHADOW);
  pc.ctx.drawImage(bed.canvas, 0, 0);
  return pc.canvas;
}

function makeBookcase(): HTMLCanvasElement {
  const pc = createPixelCanvas(34, 44);
  const bc = createPixelCanvas(34, 44);
  px(bc, 3, 3, '#6b412a', 28, 38);
  px(bc, 5, 5, '#42281d', 24, 34);
  const bookColors = ['#d94c52', '#4c82c9', '#5ca64e', '#f0c44d', '#9c6bc4', '#e07b39'];
  for (const sy of [5, 15, 25]) {
    px(bc, 5, sy + 9, '#8c5a37', 24, 2);
    for (let i = 0; i < 6; i++) {
      const bw = 3 + (i % 2);
      const bh = 7 + ((i + sy) % 2);
      px(bc, 6 + i * 4, sy + 9 - bh, bookColors[(i + sy) % bookColors.length], bw - 1, bh);
      px(bc, 6 + i * 4, sy + 9 - bh + 2, '#fff6dc', bw - 1, 1);
    }
  }
  addOutline(bc, OUT);
  drawEllipse(pc, 17, 42, 14, 2.5, SHADOW);
  pc.ctx.drawImage(bc.canvas, 0, 0);
  return pc.canvas;
}

function makeDiningTable(): HTMLCanvasElement {
  const pc = createPixelCanvas(44, 32);
  const tb = createPixelCanvas(44, 32);
  px(tb, 6, 18, '#6b412a', 4, 11);
  px(tb, 34, 18, '#6b412a', 4, 11);
  px(tb, 3, 7, '#8c5a37', 38, 13);
  px(tb, 4, 8, '#c78c5c', 36, 9);
  px(tb, 15, 8, '#fff7e6', 14, 12);
  px(tb, 16, 18, '#e8d8bc', 12, 2);
  drawCircle(tb, 19, 10, 3, '#63a8db');
  px(tb, 22, 9, '#63a8db', 2, 2);
  px(tb, 18, 6, '#e8f5ff', 2, 1);
  px(tb, 26, 7, '#f27c92', 3, 3);
  px(tb, 24, 9, '#ffe066', 2, 2);
  px(tb, 25, 11, '#d9d2c5', 3, 3);
  addOutline(tb, OUT);
  drawEllipse(pc, 22, 29.5, 19, 3, SHADOW);
  pc.ctx.drawImage(tb.canvas, 0, 0);
  return pc.canvas;
}

function makeBraidedRug(): HTMLCanvasElement {
  const pc = createPixelCanvas(68, 42);
  drawEllipse(pc, 34, 21, 32, 19, '#5e2c35');
  drawEllipse(pc, 34, 21, 29, 16.5, '#c75464');
  drawEllipse(pc, 34, 21, 25, 14, '#f2dfb8');
  drawEllipse(pc, 34, 21, 20, 11, '#68a391');
  drawEllipse(pc, 34, 21, 14, 7.5, '#f0c454');
  drawEllipse(pc, 34, 21, 8, 4.2, '#f2dfb8');
  return pc.canvas;
}

function makeHouseWindow(): HTMLCanvasElement {
  const pc = createPixelCanvas(30, 28);
  const w = createPixelCanvas(30, 28);
  px(w, 3, 2, '#6b412a', 24, 23);
  px(w, 5, 4, '#8ee0ff', 20, 18);
  px(w, 5, 14, '#69bd59', 20, 8);
  px(w, 19, 6, '#fff3a1', 4, 4);
  px(w, 14, 4, '#6b412a', 2, 18);
  px(w, 5, 12, '#6b412a', 20, 2);
  px(w, 5, 4, '#e07a8a', 4, 18);
  px(w, 21, 4, '#e07a8a', 4, 18);
  px(w, 2, 23, '#9e6840', 26, 3);
  addOutline(w, OUT);
  pc.ctx.drawImage(w.canvas, 0, 0);
  return pc.canvas;
}

function makePottedPlant(): HTMLCanvasElement {
  const pc = createPixelCanvas(18, 26);
  const p = createPixelCanvas(18, 26);
  px(p, 5, 16, '#b85c42', 8, 7);
  px(p, 4, 15, '#d47458', 10, 2);
  drawEllipse(p, 9, 10, 6, 5, '#3b8c3b');
  drawEllipse(p, 9, 9, 5, 4, '#5cb852');
  px(p, 6, 6, '#8ee06b', 3, 2);
  px(p, 11, 8, '#f5d264', 2, 2);
  addOutline(p, OUT);
  drawEllipse(pc, 9, 24, 6, 2, SHADOW);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

function makeHayNest(withEgg: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(34, 24);
  const n = createPixelCanvas(34, 24);
  drawEllipse(n, 17, 13, 13, 8, '#c9932c');
  drawEllipse(n, 17, 12, 11, 6.5, '#f0cc5c');
  drawEllipse(n, 17, 12, 7.5, 4.2, '#a37120');
  if (withEgg) {
    drawEllipse(n, 17, 10, 4.2, 5.2, '#f5ebd6');
    drawEllipse(n, 16, 9, 2.5, 3.0, '#ffffff');
  }
  addOutline(n, OUT);
  drawEllipse(pc, 17, 19, 14, 3, SHADOW);
  pc.ctx.drawImage(n.canvas, 0, 0);
  return pc.canvas;
}

function makeStrawCorner(withWool: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(38, 28);
  const s = createPixelCanvas(38, 28);
  drawEllipse(s, 19, 15, 16, 10, '#c28c2b');
  drawEllipse(s, 19, 14, 14, 8.5, '#edd066');
  px(s, 8, 12, '#d4a235', 22, 2);
  px(s, 10, 17, '#d4a235', 18, 2);
  if (withWool) {
    drawCircle(s, 19, 13, 6, '#e8e2d8');
    drawCircle(s, 17, 11, 4, '#ffffff');
    drawCircle(s, 22, 12, 3.5, '#fff9ee');
    px(s, 15, 13, '#d1c7b8', 6, 1);
  }
  addOutline(s, OUT);
  drawEllipse(pc, 19, 23, 16, 3, SHADOW);
  pc.ctx.drawImage(s.canvas, 0, 0);
  return pc.canvas;
}

function makeWorkbench(): HTMLCanvasElement {
  const pc = createPixelCanvas(58, 36);
  const w = createPixelCanvas(58, 36);
  // Legs
  px(w, 6, 20, '#5e3824', 5, 13);
  px(w, 47, 20, '#5e3824', 5, 13);
  // Lower plank shelf
  px(w, 6, 26, '#9e6840', 46, 4);
  // Sturdy thick bench top
  px(w, 3, 10, '#7d4d32', 52, 12);
  px(w, 4, 11, '#c99161', 50, 8);
  px(w, 4, 11, '#e6b888', 50, 2);
  // Lumber planks + saw + mallet on top!
  px(w, 8, 12, '#edd0a4', 18, 5);
  px(w, 32, 11, '#b8c2cc', 10, 3); // saw blade
  px(w, 42, 10, '#c94c4c', 4, 4); // saw handle
  px(w, 26, 6, '#a3b0bd', 6, 4); // mallet head
  px(w, 28, 10, '#8f5a38', 2, 5); // mallet handle
  addOutline(w, OUT);
  drawEllipse(pc, 29, 33, 25, 3, SHADOW);
  pc.ctx.drawImage(w.canvas, 0, 0);
  return pc.canvas;
}

function makeBlueprintBoard(): HTMLCanvasElement {
  const pc = createPixelCanvas(38, 28);
  const b = createPixelCanvas(38, 28);
  px(b, 3, 3, '#6b412a', 32, 22);
  px(b, 5, 5, '#3b6ea6', 28, 18);
  // White blueprint lines (house/bridge sketch!)
  px(b, 8, 11, '#d9f0ff', 10, 8);
  px(b, 8, 10, '#ffffff', 10, 1);
  px(b, 21, 14, '#d9f0ff', 9, 2);
  px(b, 23, 8, '#d9f0ff', 5, 5);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeStoneOven(): HTMLCanvasElement {
  const pc = createPixelCanvas(48, 48);
  const o = createPixelCanvas(48, 48);
  px(o, 15, 2, '#7d7f8a', 18, 14);
  drawEllipse(o, 24, 24, 18, 14, '#a66b52');
  px(o, 6, 22, '#995c44', 36, 21);
  px(o, 8, 23, '#bf7d62', 32, 6);
  // Arch opening (fire glows inside)
  drawEllipse(o, 24, 34, 9, 7, '#2b1e24');
  px(o, 15, 34, '#2b1e24', 18, 9);
  // Warm golden loaf on wooden peel beside oven!
  px(o, 6, 40, '#6e452d', 36, 4);
  drawEllipse(o, 11, 37, 4, 2.5, '#f0b85c');
  addOutline(o, OUT);
  drawEllipse(pc, 24, 45, 20, 3, SHADOW);
  pc.ctx.drawImage(o.canvas, 0, 0);
  return pc.canvas;
}

function makeCauldron(): HTMLCanvasElement {
  const pc = createPixelCanvas(30, 32);
  const c = createPixelCanvas(30, 32);
  // Little fire logs underneath
  px(c, 8, 26, '#7d4d32', 14, 3);
  px(c, 11, 24, '#f59c2f', 8, 4);
  px(c, 13, 23, '#ffe478', 4, 3);
  // Iron cauldron belly
  drawEllipse(c, 15, 17, 10, 8.5, '#3b3c45');
  drawEllipse(c, 14, 15, 7, 5, '#595c6b');
  // Rim & bubbling warm golden soup/jam top
  drawEllipse(c, 15, 10, 9.5, 3.8, '#2c2c33');
  drawEllipse(c, 15, 10, 7.5, 2.6, '#f29c38');
  px(c, 12, 9, '#fff099', 2, 2);
  px(c, 17, 10, '#fff099', 2, 1);
  addOutline(c, OUT);
  drawEllipse(pc, 15, 29, 10, 2.5, SHADOW);
  pc.ctx.drawImage(c.canvas, 0, 0);
  return pc.canvas;
}

function makePantryShelf(): HTMLCanvasElement {
  const pc = createPixelCanvas(36, 44);
  const p = createPixelCanvas(36, 44);
  px(p, 3, 3, '#6b412a', 30, 38);
  px(p, 5, 5, '#42281d', 26, 34);
  for (const sy of [13, 24, 35]) px(p, 5, sy, '#9e6840', 26, 2);
  // Jam jars
  for (const [jx, col] of [[7, '#e0465e'], [13, '#f5c242'], [19, '#a66bc4'], [25, '#e88d38']] as const) {
    px(p, jx, 7, col, 4, 6);
    px(p, jx, 6, '#e8e2d8', 4, 2);
  }
  // Flour sacks & cake dome
  px(p, 8, 17, '#f2ebd9', 7, 7);
  px(p, 18, 18, '#fff7e6', 10, 6);
  px(p, 19, 16, '#f27c92', 8, 2);
  px(p, 9, 28, '#f0b85c', 8, 7);
  px(p, 21, 29, '#f2ebd9', 8, 6);
  addOutline(p, OUT);
  drawEllipse(pc, 18, 42, 15, 2.5, SHADOW);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 7. M2 WORLD PROPS (Fence gap, Bridge, Birdhouse, Boat, Sparkle Pebble, Pond Water)
// ---------------------------------------------------------------------------
function makeGartenstufe(fixed: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 20);
  const g = createPixelCanvas(32, 20);
  if (fixed) {
    px(g, 2, 3, '#7d4f32', 28, 14);
    px(g, 3, 4, '#c79161', 26, 5);
    px(g, 3, 10, '#b57e4e', 26, 5);
    px(g, 5, 5, '#dbe0e6', 2, 2);
    px(g, 25, 5, '#dbe0e6', 2, 2);
    px(g, 5, 11, '#dbe0e6', 2, 2);
    px(g, 25, 11, '#dbe0e6', 2, 2);
  } else {
    px(g, 3, 5, '#6e452d', 26, 10);
    px(g, 5, 7, '#4f3021', 22, 6);
    px(g, 8, 7, '#9aa4b0', 6, 4);
    px(g, 19, 8, '#7d4f32', 6, 3);
    for (let x = 4; x < 28; x += 4) {
      px(g, x, 4, '#ffe88a', 2, 1);
      px(g, x, 15, '#ffe88a', 2, 1);
    }
  }
  addOutline(g, OUT);
  pc.ctx.drawImage(g.canvas, 0, 0);
  return pc.canvas;
}

function makeFenceGap(fixed: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(34, 24);
  const f = createPixelCanvas(34, 24);
  if (fixed) {
    px(f, 2, 8, '#9e6840', 30, 3);
    px(f, 2, 14, '#875532', 30, 3);
    for (const x of [2, 15, 28]) {
      px(f, x, 5, '#6b412a', 4, 15);
      px(f, x + 1, 6, '#c99161', 2, 12);
    }
  } else {
    // Crooked wobbly broken posts + golden dotted cue
    px(f, 3, 9, '#6b412a', 4, 12);
    px(f, 26, 8, '#6b412a', 4, 13);
    px(f, 8, 17, '#9e6840', 9, 3);
    px(f, 18, 14, '#875532', 7, 3);
    for (let x = 6; x < 27; x += 4) {
      px(f, x, 5, '#ffe88a', 2, 1);
      px(f, x, 21, '#ffe88a', 2, 1);
    }
  }
  addOutline(f, OUT);
  pc.ctx.drawImage(f.canvas, 0, 0);
  return pc.canvas;
}

function makeBridge(fixed: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 42);
  const b = createPixelCanvas(64, 42);
  if (fixed) {
    // Sturdy wide timber bridge deck
    px(b, 2, 8, '#6b412a', 60, 26);
    for (let x = 4; x < 60; x += 5) {
      px(b, x, 9, x % 10 === 4 ? '#d49d6a' : '#c48c59', 4, 24);
      px(b, x, 10, '#ebd0ad', 4, 1);
    }
    // Rails top & bottom
    px(b, 2, 4, '#5e3824', 60, 5);
    px(b, 2, 32, '#5e3824', 60, 5);
    for (const pxPos of [4, 20, 38, 56]) {
      px(b, pxPos, 2, '#9e6840', 4, 8);
      px(b, pxPos, 30, '#9e6840', 4, 8);
    }
  } else {
    // Broken planks on both ends with gap over river
    px(b, 2, 8, '#6b412a', 18, 26);
    px(b, 44, 8, '#6b412a', 18, 26);
    for (let x = 4; x < 18; x += 5) px(b, x, 10, '#9e6840', 4, 22);
    for (let x = 46; x < 60; x += 5) px(b, x, 10, '#9e6840', 4, 22);
    for (let x = 20; x < 44; x += 4) {
      px(b, x, 10, '#ffe88a', 2, 2);
      px(b, x, 30, '#ffe88a', 2, 2);
    }
  }
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 3b. PIP (Squirrel Messenger, 32x32 — default & berry-scarf variant after sq6)
// ---------------------------------------------------------------------------
function makePipFrame(variant: 'idle0' | 'idle1' | 'blink' | 'wave', withScarf: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const bob = variant === 'idle1' ? 1 : 0;
  const body = createPixelCanvas(32, 32);

  // Fluffy curled squirrel tail behind body
  drawEllipse(body, 23, 18 + bob, 4.5, 6.5, '#b85d2e');
  drawEllipse(body, 23.5, 17 + bob, 3.2, 4.6, '#d97c43');
  drawEllipse(body, 24, 15 + bob, 1.8, 2.2, '#f2a46f');

  // Round squirrel ears
  drawCircle(body, 11, 9 + bob, 2.6, '#b85d2e');
  drawCircle(body, 19, 9 + bob, 2.6, '#b85d2e');
  drawCircle(body, 11, 9 + bob, 1.4, '#f0b695');
  drawCircle(body, 19, 9 + bob, 1.4, '#f0b695');

  // Head
  drawEllipse(body, 15, 14 + bob, 6.2, 5.4, '#c76936');
  drawEllipse(body, 15, 14.8 + bob, 5.0, 4.0, '#f0caa0');

  // Cute red messenger cap with golden button
  px(body, 9, 6 + bob, '#c94141', 12, 4);
  px(body, 10, 5 + bob, '#eb6363', 9, 2);
  px(body, 8, 9 + bob, '#a32c2c', 15, 2);
  px(body, 14, 4 + bob, '#f5c242', 2, 2);

  // Face
  if (variant === 'blink') {
    px(body, 12, 13 + bob, OUT, 2, 1);
    px(body, 17, 13 + bob, OUT, 2, 1);
  } else {
    px(body, 12, 12 + bob, OUT, 2, 2);
    px(body, 17, 12 + bob, OUT, 2, 2);
    px(body, 12, 12 + bob, '#ffffff', 1, 1);
    px(body, 17, 12 + bob, '#ffffff', 1, 1);
  }
  px(body, 14, 15 + bob, '#6e3a2a', 2, 1);
  px(body, 10, 15 + bob, '#f28ca0', 2, 1);
  px(body, 18, 15 + bob, '#f28ca0', 2, 1);

  // Body & light cream belly
  drawEllipse(body, 15, 23 + bob, 5.8, 5.6, '#c76936');
  drawEllipse(body, 15, 23.5 + bob, 3.8, 4.2, '#f5dec2');

  // Little satchel strap (messenger!)
  px(body, 11, 20 + bob, '#6e452d', 8, 1);
  px(body, 16, 22 + bob, '#8c5a3c', 4, 4);
  px(body, 17, 23 + bob, '#f5c242', 2, 1);

  // Colorful berry-striped scarf (sq6 reward!)
  if (withScarf) {
    px(body, 9, 18 + bob, '#4f99e8', 12, 3);
    px(body, 11, 18 + bob, '#f5c242', 2, 3);
    px(body, 15, 18 + bob, '#e04f78', 2, 3);
    px(body, 18, 18 + bob, '#f5c242', 2, 3);
    px(body, 10, 21 + bob, '#e04f78', 3, 5);
    px(body, 10, 23 + bob, '#4f99e8', 3, 2);
  }

  // Feet & arms
  px(body, 11, 28, '#874220', 3, 2);
  px(body, 16, 28, '#874220', 3, 2);
  if (variant === 'wave') {
    px(body, 7, 17 + bob, '#c76936', 3, 4);
    px(body, 20, 21 + bob, '#c76936', 3, 3);
  } else {
    px(body, 8, 21 + bob, '#c76936', 3, 3);
    px(body, 20, 21 + bob, '#c76936', 3, 3);
  }

  addOutline(body, OUT);
  drawEllipse(pc, 15.5, 29.5, 6.8, 2.1, SHADOW);
  pc.ctx.drawImage(body.canvas, 0, 0);
  return pc.canvas;
}

function makeZauberbaumPortrait(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 32);
  const b = createPixelCanvas(32, 32);
  // Blossom crown
  drawCircle(b, 16, 12, 10.5, '#5da844');
  drawCircle(b, 10, 14, 6.5, '#72c254');
  drawCircle(b, 22, 14, 6.5, '#72c254');
  const petals = ['#ff88b8', '#ffe478', '#8ad6ff', '#ffffff', '#ff9e70'];
  [[10, 9], [16, 6], [22, 10], [13, 14], [20, 13], [8, 15]].forEach(([x, y], i) => {
    px(b, x, y, petals[i % petals.length], 2, 2);
  });
  // Trunk face
  px(b, 11, 18, '#875838', 10, 11);
  px(b, 12, 19, '#a67048', 8, 9);
  px(b, 13, 21, OUT, 2, 2);
  px(b, 18, 21, OUT, 2, 2);
  px(b, 14, 24, '#593622', 5, 1);
  px(b, 12, 23, '#f294a4', 2, 1);
  px(b, 19, 23, '#f294a4', 2, 1);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 7b. M3 WORLD PROPS (Blumenhügel, Beerenpfad, Picknickwiese & Hoffest)
// ---------------------------------------------------------------------------
function makeBasteltisch(): HTMLCanvasElement {
  const pc = createPixelCanvas(48, 32);
  const b = createPixelCanvas(48, 32);
  // Wooden legs & tabletop
  px(b, 6, 20, '#6e452d', 4, 9);
  px(b, 38, 20, '#6e452d', 4, 9);
  px(b, 4, 12, '#8c5a3c', 40, 10);
  px(b, 5, 11, '#c98f60', 38, 7);
  // Colorful woven cloth runner
  px(b, 14, 11, '#fff3d6', 20, 10);
  px(b, 14, 19, '#e04f78', 20, 2);
  // Yarn balls, scissors, flowers
  drawCircle(b, 9, 13, 3.0, '#eb638b');
  drawCircle(b, 13, 14, 2.5, '#5ba8f0');
  drawCircle(b, 39, 13, 2.8, '#f5c242');
  px(b, 18, 12, '#5ec94b', 3, 4);
  px(b, 17, 11, '#ff7eb0', 2, 2);
  px(b, 22, 11, '#ffe478', 3, 3);
  px(b, 27, 13, '#cfd6db', 6, 2);
  px(b, 26, 12, '#e04f78', 2, 4);
  px(b, 32, 11, '#85d669', 3, 3);
  addOutline(b, OUT);
  drawEllipse(pc, 24, 29, 20, 2.8, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeBluetentor(): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 48);
  const b = createPixelCanvas(64, 48);
  // Two sturdy grounded wooden posts
  px(b, 6, 18, '#6e452d', 7, 27);
  px(b, 51, 18, '#6e452d', 7, 27);
  px(b, 7, 19, '#a66e46', 5, 25);
  px(b, 52, 19, '#a66e46', 5, 25);
  // Arched vine-covered beam
  px(b, 6, 11, '#6e452d', 52, 8);
  px(b, 12, 6, '#6e452d', 40, 7);
  px(b, 8, 12, '#4ea344', 48, 7);
  px(b, 14, 7, '#64c254', 36, 7);
  // Hanging vine tendrils
  px(b, 13, 19, '#4ea344', 2, 7);
  px(b, 49, 19, '#4ea344', 2, 7);
  px(b, 5, 24, '#4ea344', 3, 8);
  px(b, 56, 22, '#4ea344', 3, 9);
  // Blossom flowers along arch
  const colors = ['#ff85b3', '#ffe478', '#7acbff', '#ffffff', '#ff996b'];
  [[10, 14], [17, 9], [24, 8], [32, 7], [40, 8], [47, 9], [54, 14], [14, 21], [50, 20]].forEach(([x, y], i) => {
    drawCircle(b, x, y, 2.4, colors[i % colors.length]);
    px(b, x - 1, y - 1, '#fff8c2', 1, 1);
  });
  addOutline(b, OUT);
  drawEllipse(pc, 10, 45, 5, 2, SHADOW);
  drawEllipse(pc, 54, 45, 5, 2, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeFesttafel(state: 'empty' | 'soup' | 'full'): HTMLCanvasElement {
  const pc = createPixelCanvas(80, 36);
  const b = createPixelCanvas(80, 36);
  // Wooden legs
  px(b, 10, 24, '#6e452d', 5, 9);
  px(b, 65, 24, '#6e452d', 5, 9);
  // Long table frame
  px(b, 6, 12, '#8c5a3c', 68, 13);
  // Checkered red & cream festive tablecloth
  px(b, 6, 10, '#fff5de', 68, 13);
  for (let x = 6; x < 74; x += 8) {
    px(b, x, 10, '#d95463', Math.min(4, 74 - x), 4);
    if (x + 4 < 74) px(b, x + 4, 14, '#d95463', Math.min(4, 74 - (x + 4)), 4);
    px(b, x, 18, '#d95463', Math.min(4, 74 - x), 5);
  }
  // Plates
  [18, 30, 50, 62].forEach((x) => {
    drawEllipse(b, x, 14, 3.5, 2.0, '#ffffff');
    drawEllipse(b, x, 14, 2.0, 1.0, '#d8e3eb');
  });
  // Small flower vase in center if empty
  if (state === 'empty') {
    px(b, 38, 11, '#7bb8ed', 4, 5);
    drawCircle(b, 40, 9, 2.5, '#ff85b3');
    px(b, 39, 8, '#ffe478', 2, 2);
  }
  // Steaming pumpkin soup pot
  if (state === 'soup' || state === 'full') {
    drawEllipse(b, 26, 13, 6.5, 4.5, '#4c5763');
    drawEllipse(b, 26, 11, 5.2, 2.5, '#f0942b');
    px(b, 24, 10, '#ffd46e', 3, 1);
    px(b, 25, 5, '#ffffff', 1, 3);
    px(b, 28, 4, '#ffffff', 1, 3);
  }
  // Golden honey-apple cake
  if (state === 'full') {
    drawEllipse(b, 54, 14, 7.0, 3.5, '#fff7e6');
    px(b, 48, 8, '#d9954c', 12, 6);
    px(b, 48, 7, '#f7c954', 12, 3);
    px(b, 50, 6, '#e04f58', 2, 2);
    px(b, 54, 5, '#e04f58', 2, 2);
    px(b, 57, 6, '#e04f58', 2, 2);
  }
  addOutline(b, OUT);
  drawEllipse(pc, 40, 33, 35, 3.2, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makePartyBell(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 40);
  const b = createPixelCanvas(32, 40);
  // Grounded wooden arch frame
  px(b, 6, 8, '#6e452d', 4, 29);
  px(b, 22, 8, '#6e452d', 4, 29);
  px(b, 4, 5, '#8c5a3c', 24, 5);
  px(b, 5, 6, '#c78c5c', 22, 2);
  // Hanging rope & golden bell
  px(b, 15, 10, '#593622', 2, 4);
  px(b, 11, 14, '#f5c242', 10, 10);
  px(b, 9, 22, '#f5c242', 14, 4);
  px(b, 12, 15, '#fff3a1', 3, 7);
  px(b, 10, 23, '#d9981e', 12, 2);
  drawCircle(b, 16, 27, 2.2, '#b87414');
  // Red bow ribbon
  px(b, 13, 12, '#e04f58', 6, 2);
  addOutline(b, OUT);
  drawEllipse(pc, 16, 37, 11, 2.4, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeWimpelkette(): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 36);
  const b = createPixelCanvas(64, 36);
  // Two grounded wooden poles
  px(b, 4, 8, '#6e452d', 4, 25);
  px(b, 56, 8, '#6e452d', 4, 25);
  // Draped string & colorful triangular pennants
  const flagCols = ['#ff6b8b', '#ffd84d', '#5eb5f7', '#78db63', '#b988ff', '#ff9e4f'];
  for (let i = 0; i < 6; i++) {
    const fx = 9 + i * 8;
    const fy = 10 + Math.round(Math.sin((i / 5) * Math.PI) * 5);
    px(b, fx, fy, '#593622', 8, 1);
    px(b, fx + 1, fy + 1, flagCols[i % flagCols.length], 6, 3);
    px(b, fx + 2, fy + 4, flagCols[i % flagCols.length], 4, 3);
    px(b, fx + 3, fy + 7, flagCols[i % flagCols.length], 2, 2);
  }
  addOutline(b, OUT);
  drawEllipse(pc, 6, 33, 3.5, 1.5, SHADOW);
  drawEllipse(pc, 58, 33, 3.5, 1.5, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeHolzlaterne(): HTMLCanvasElement {
  const pc = createPixelCanvas(24, 36);
  const b = createPixelCanvas(24, 36);
  // Grounded wooden standing post
  px(b, 9, 15, '#6e452d', 6, 18);
  px(b, 7, 30, '#593622', 10, 3);
  px(b, 10, 16, '#9c663e', 3, 14);
  // Warm golden lantern cage on top
  px(b, 6, 4, '#6e452d', 12, 3);
  px(b, 7, 7, '#ffef8c', 10, 8);
  px(b, 9, 8, '#ffffff', 3, 5);
  px(b, 6, 14, '#6e452d', 12, 2);
  addOutline(b, OUT);
  drawEllipse(pc, 12, 33, 6.5, 2.0, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeSonnenschirm(): HTMLCanvasElement {
  const pc = createPixelCanvas(36, 42);
  const b = createPixelCanvas(36, 42);
  // Wooden pole & base stand
  px(b, 16, 14, '#6e452d', 4, 24);
  drawEllipse(b, 18, 37, 6.5, 2.5, '#8c5a3c');
  // Flower-striped parasol canopy
  drawEllipse(b, 18, 12, 15, 7, '#ff7ca6');
  px(b, 8, 9, '#fff5de', 5, 8);
  px(b, 16, 6, '#ffe478', 4, 11);
  px(b, 23, 9, '#7acbff', 5, 8);
  drawCircle(b, 18, 4, 2, '#f5c242');
  addOutline(b, OUT);
  drawEllipse(pc, 18, 39, 9, 2.2, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeKuscheldecke(): HTMLCanvasElement {
  const pc = createPixelCanvas(48, 32);
  const b = createPixelCanvas(48, 32);
  // Quilted patchwork picnic blanket
  px(b, 4, 4, '#fff2d6', 40, 24);
  const cols = ['#ff8ca8', '#7acbff', '#ffe478', '#8ad978'];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      px(b, 6 + c * 9, 6 + r * 7, cols[(r + c) % cols.length], 9, 7);
    }
  }
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makePilzHocker(): HTMLCanvasElement {
  const pc = createPixelCanvas(20, 20);
  const b = createPixelCanvas(20, 20);
  px(b, 7, 10, '#f0e2c6', 6, 7);
  drawEllipse(b, 10, 8, 7, 4.5, '#d95454');
  px(b, 6, 6, '#fff8eb', 2, 2);
  px(b, 11, 5, '#fff8eb', 2, 2);
  px(b, 13, 8, '#fff8eb', 1, 1);
  addOutline(b, OUT);
  drawEllipse(pc, 10, 17.5, 5.5, 1.8, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeMeisterAbzeichen(): HTMLCanvasElement {
  const pc = createPixelCanvas(20, 20);
  const b = createPixelCanvas(20, 20);
  px(b, 6, 12, '#e04f58', 3, 6);
  px(b, 11, 12, '#e04f58', 3, 6);
  drawCircle(b, 10, 8, 6, '#f5c242');
  drawCircle(b, 10, 8, 4, '#fff09c');
  px(b, 9, 6, '#d9981e', 2, 4);
  px(b, 8, 7, '#d9981e', 4, 2);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeRedToadstool(): HTMLCanvasElement {
  const pc = createPixelCanvas(18, 18);
  const b = createPixelCanvas(18, 18);
  px(b, 7, 9, '#f5ead6', 4, 6);
  drawEllipse(b, 9, 7, 6, 4, '#e04141');
  px(b, 5, 6, '#ffffff', 2, 2);
  px(b, 10, 4, '#ffffff', 2, 2);
  px(b, 12, 7, '#ffffff', 1, 1);
  addOutline(b, OUT);
  drawEllipse(pc, 9, 15.5, 4.5, 1.4, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 7c. M4A INTERIOR FURNITURE & SUBTERRANEAN CAVE TILES
// ---------------------------------------------------------------------------
function makeAquarium(): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 38);
  const b = createPixelCanvas(64, 38);
  // Warm wooden stand cabinet
  px(b, 4, 24, '#6e452d', 56, 11);
  px(b, 6, 26, '#9c663e', 24, 7);
  px(b, 34, 26, '#9c663e', 24, 7);
  px(b, 28, 29, '#f5c242', 2, 2);
  px(b, 34, 29, '#f5c242', 2, 2);
  // Glowing aqua glass tank
  px(b, 4, 4, '#2d5973', 56, 21);
  px(b, 6, 6, '#3b9be0', 52, 17);
  px(b, 6, 6, '#62c4f5', 52, 6);
  // Sandy floor, pebbles & swaying seaweed
  px(b, 6, 20, '#e8cb8e', 52, 3);
  px(b, 12, 13, '#3c9e53', 2, 7);
  px(b, 14, 15, '#58c96b', 2, 5);
  px(b, 48, 12, '#3c9e53', 2, 8);
  px(b, 46, 15, '#58c96b', 2, 5);
  drawCircle(b, 30, 20, 2.5, '#ff85a8');
  // Subtle glass shine & wooden rim
  px(b, 9, 7, '#c2f0ff', 2, 9);
  px(b, 13, 7, '#c2f0ff', 1, 5);
  px(b, 3, 2, '#6e452d', 58, 3);
  addOutline(b, OUT);
  drawEllipse(pc, 32, 35.5, 28, 2.2, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeCrystalShelf(): HTMLCanvasElement {
  const pc = createPixelCanvas(48, 38);
  const b = createPixelCanvas(48, 38);
  px(b, 4, 3, '#6e452d', 40, 32);
  px(b, 6, 5, '#4c2e1f', 36, 28);
  px(b, 5, 13, '#a66e46', 38, 3);
  px(b, 5, 23, '#a66e46', 38, 3);
  px(b, 4, 32, '#8c5a3c', 40, 3);
  addOutline(b, OUT);
  drawEllipse(pc, 24, 35.5, 20, 2.0, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeKitchenCounter(): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 28);
  const b = createPixelCanvas(64, 28);
  // Warm cream & oak counter base
  px(b, 3, 9, '#6e452d', 58, 16);
  px(b, 5, 11, '#f2dfb8', 54, 12);
  // Countertop
  px(b, 2, 6, '#b88154', 60, 5);
  px(b, 3, 6, '#d9a477', 58, 2);
  // Built-in little stove on left
  px(b, 8, 5, '#4a525e', 16, 6);
  drawCircle(b, 12, 8, 2, '#2d323a');
  drawCircle(b, 20, 8, 2, '#2d323a');
  px(b, 8, 13, '#3c434d', 16, 9);
  px(b, 10, 15, '#ff9c42', 12, 4);
  // Little sink on right
  px(b, 42, 6, '#cfd8e3', 14, 4);
  px(b, 44, 7, '#69c2f5', 10, 2);
  px(b, 48, 2, '#8d9ba8', 2, 5);
  // Fruit bowl in middle
  drawEllipse(b, 33, 6, 4.5, 2.2, '#e04f58');
  px(b, 31, 4, '#f7c948', 2, 2);
  px(b, 34, 4, '#7ac943', 2, 2);
  addOutline(b, OUT);
  drawEllipse(pc, 32, 25.5, 29, 2.0, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makePlayCorner(): HTMLCanvasElement {
  const pc = createPixelCanvas(50, 32);
  const b = createPixelCanvas(50, 32);
  // Soft pastel play mat
  px(b, 3, 6, '#fff3d6', 44, 22);
  px(b, 5, 8, '#9fd9ff', 20, 9);
  px(b, 25, 8, '#ffe694', 20, 9);
  px(b, 5, 17, '#ffc2d6', 20, 9);
  px(b, 25, 17, '#a8e69a', 20, 9);
  // Cute wooden toy train
  px(b, 10, 12, '#e04f58', 8, 5);
  px(b, 10, 9, '#4e86d4', 4, 4);
  px(b, 19, 13, '#f5c242', 6, 4);
  drawCircle(b, 12, 17, 1.5, '#3b2422');
  drawCircle(b, 16, 17, 1.5, '#3b2422');
  drawCircle(b, 22, 17, 1.5, '#3b2422');
  // Building blocks
  px(b, 32, 19, '#eb6363', 5, 5);
  px(b, 38, 19, '#5ba8f0', 5, 5);
  px(b, 35, 14, '#f5c242', 5, 5);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeLoftStairs(): HTMLCanvasElement {
  const pc = createPixelCanvas(32, 44);
  const b = createPixelCanvas(32, 44);
  px(b, 4, 4, '#6e452d', 24, 37);
  for (let y = 7; y < 38; y += 5) {
    px(b, 6, y, '#c98f60', 20, 4);
    px(b, 6, y, '#e0b082', 20, 1);
  }
  px(b, 3, 2, '#593622', 3, 40);
  px(b, 26, 2, '#593622', 3, 40);
  addOutline(b, OUT);
  drawEllipse(pc, 16, 41.5, 13, 2.0, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeStarRug(): HTMLCanvasElement {
  const pc = createPixelCanvas(64, 40);
  const b = createPixelCanvas(64, 40);
  drawEllipse(b, 32, 20, 29, 17, '#415a9c');
  drawEllipse(b, 32, 20, 25, 14, '#5674bd');
  drawEllipse(b, 32, 20, 18, 10, '#364d87');
  // Golden stars
  [[20, 15], [44, 15], [32, 20], [22, 26], [42, 26]].forEach(([x, y]) => {
    px(b, x, y - 2, '#ffe878', 2, 5);
    px(b, x - 2, y, '#ffe878', 6, 2);
  });
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeFairyLights(): HTMLCanvasElement {
  const pc = createPixelCanvas(84, 18);
  const b = createPixelCanvas(84, 18);
  const cols = ['#ff7ca6', '#ffe478', '#7acbff', '#85e67a', '#c99cff'];
  for (let i = 0; i < 8; i++) {
    const x = 6 + i * 10;
    const y = 3 + Math.round(Math.sin((i / 7) * Math.PI) * 6);
    px(b, x, y - 1, '#593622', 10, 1);
    drawCircle(b, x + 2, y + 3, 2.4, cols[i % cols.length]);
    px(b, x + 1, y + 2, '#ffffff', 1, 1);
  }
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeArmchair(): HTMLCanvasElement {
  const pc = createPixelCanvas(28, 28);
  const b = createPixelCanvas(28, 28);
  px(b, 5, 5, '#b84256', 18, 14);
  px(b, 7, 7, '#e0677c', 14, 10);
  px(b, 3, 12, '#a13347', 5, 11);
  px(b, 20, 12, '#a13347', 5, 11);
  px(b, 7, 15, '#eb8698', 14, 7);
  px(b, 6, 22, '#6e452d', 4, 3);
  px(b, 18, 22, '#6e452d', 4, 3);
  addOutline(b, OUT);
  drawEllipse(pc, 14, 25, 11, 2.2, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makePetBed(): HTMLCanvasElement {
  const pc = createPixelCanvas(30, 22);
  const b = createPixelCanvas(30, 22);
  drawEllipse(b, 15, 12, 12, 8, '#c96f4b');
  drawEllipse(b, 15, 12, 8.5, 5.5, '#ffe8b8');
  px(b, 12, 10, '#f5c242', 6, 3);
  addOutline(b, OUT);
  drawEllipse(pc, 15, 19, 11, 2.0, SHADOW);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeCaveFloorTile(variant: number): HTMLCanvasElement {
  const pc = createPixelCanvas(16, 16);
  const base = variant % 2 === 0 ? '#5c555f' : '#564f59';
  px(pc, 0, 0, base, 16, 16);
  const seed = (variant * 31) & 15;
  px(pc, (seed + 2) % 12, (seed + 3) % 12, '#6c6470', 4, 3);
  px(pc, (seed + 9) % 12, (seed + 7) % 12, '#4a434d', 3, 2);
  if (variant === 2) px(pc, 6, 10, '#78707d', 2, 2);
  if (variant === 3) px(pc, 10, 4, '#878091', 2, 1);
  return pc.canvas;
}

function makeCaveWallTile(part: 'top' | 'mid' | 'base'): HTMLCanvasElement {
  const pc = createPixelCanvas(16, 16);
  if (part === 'top') {
    px(pc, 0, 0, '#2e2933', 16, 16);
    px(pc, 0, 12, '#3d3742', 16, 4);
  } else if (part === 'mid') {
    px(pc, 0, 0, '#443d4a', 16, 16);
    px(pc, 1, 2, '#544c5c', 6, 5);
    px(pc, 9, 4, '#544c5c', 6, 6);
    px(pc, 4, 10, '#4c4454', 7, 4);
  } else {
    px(pc, 0, 0, '#3d3642', 16, 16);
    px(pc, 2, 2, '#4f4657', 5, 5);
    px(pc, 9, 6, '#4f4657', 5, 6);
    px(pc, 0, 13, '#2d2730', 16, 3);
  }
  return pc.canvas;
}

function makeCaveWaterTile(): HTMLCanvasElement {
  const pc = createPixelCanvas(16, 16);
  px(pc, 0, 0, '#2b6787', 16, 16);
  px(pc, 2, 4, '#4499bf', 5, 1);
  px(pc, 8, 10, '#62c4e8', 5, 1);
  return pc.canvas;
}

function makeBirdhouse(): HTMLCanvasElement {
  const pc = createPixelCanvas(20, 22);
  const b = createPixelCanvas(20, 22);
  px(b, 4, 9, '#f2dfb8', 12, 10);
  px(b, 2, 6, '#5a94c9', 16, 4);
  px(b, 5, 3, '#7bb8ed', 10, 4);
  drawCircle(b, 10, 14, 2.5, OUT);
  px(b, 9, 17, '#c78c5c', 2, 2);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeWoodBoat(): HTMLCanvasElement {
  const pc = createPixelCanvas(30, 24);
  const b = createPixelCanvas(30, 24);
  // Sail
  px(b, 14, 3, '#6b412a', 2, 13);
  px(b, 16, 4, '#fff7e6', 8, 9);
  px(b, 16, 6, '#f27c92', 8, 2);
  // Hull
  drawEllipse(b, 15, 17, 11, 4.5, '#b57b52');
  px(b, 6, 15, '#d9a477', 18, 3);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeBlueBird(open: boolean): HTMLCanvasElement {
  const pc = createPixelCanvas(14, 12);
  const b = createPixelCanvas(14, 12);
  drawEllipse(b, 7, 7, 4, 3, '#4fa8f0');
  px(b, 3, 5, open ? '#87d0ff' : '#337ec2', 5, open ? 3 : 2);
  px(b, 10, 6, '#f5c242', 2, 2);
  px(b, 8, 5, OUT, 1, 1);
  addOutline(b, OUT);
  pc.ctx.drawImage(b.canvas, 0, 0);
  return pc.canvas;
}

function makeSparklePebble(): HTMLCanvasElement {
  const pc = createPixelCanvas(18, 14);
  const s = createPixelCanvas(18, 14);
  drawEllipse(s, 7, 8, 4.5, 3.2, '#69d4ff');
  drawEllipse(s, 12, 7, 3.2, 2.5, '#ffe878');
  px(s, 5, 6, '#ffffff', 2, 2);
  px(s, 11, 5, '#ffffff', 2, 2);
  addOutline(s, OUT);
  pc.ctx.drawImage(s.canvas, 0, 0);
  return pc.canvas;
}

function makePondWaterIcon(): HTMLCanvasElement {
  const pc = createPixelCanvas(18, 18);
  const p = createPixelCanvas(18, 18);
  drawEllipse(p, 9, 11, 5, 5, '#46b5f5');
  px(p, 7, 4, '#46b5f5', 4, 4);
  px(p, 8, 2, '#46b5f5', 2, 3);
  px(p, 6, 9, '#b8eaff', 2, 4);
  addOutline(p, OUT);
  pc.ctx.drawImage(p.canvas, 0, 0);
  return pc.canvas;
}

// ---------------------------------------------------------------------------
// 8. CRISP 20x20 UI & CRAFTING ICONS
// ---------------------------------------------------------------------------
function makeSimpleIcon(id: string): HTMLCanvasElement {
  const pc = createPixelCanvas(20, 20);
  switch (id) {
    case 'holzbrett':
      px(pc, 2, 6, '#c78c5c', 16, 4);
      px(pc, 2, 10, '#9e6840', 16, 4);
      px(pc, 3, 6, '#e8bc8e', 14, 2);
      px(pc, 5, 8, '#6e452d', 1, 1);
      px(pc, 14, 8, '#6e452d', 1, 1);
      break;
    case 'zaun_set':
    case 'fence':
      px(pc, 3, 5, '#9e6840', 3, 12);
      px(pc, 14, 5, '#9e6840', 3, 12);
      px(pc, 2, 8, '#d49d6a', 16, 3);
      px(pc, 2, 13, '#c48c59', 16, 3);
      break;
    case 'brueckenbalken_pack':
    case 'bridge':
      px(pc, 2, 7, '#c99161', 16, 6);
      for (const x of [5, 9, 13]) px(pc, x, 7, '#6b412a', 1, 6);
      px(pc, 6, 13, '#e8bc8e', 8, 2);
      break;
    case 'holzlaterne':
      px(pc, 6, 4, '#5e3824', 8, 12);
      px(pc, 7, 6, '#ffe878', 6, 8);
      px(pc, 9, 7, '#ffffff', 2, 5);
      break;
    case 'karotten_muffin':
      px(pc, 5, 11, '#c99161', 10, 6);
      drawEllipse(pc, 10, 9, 6, 4.5, '#f09438');
      px(pc, 9, 4, '#56b54b', 3, 3);
      break;
    case 'beerenmarmelade':
      px(pc, 5, 6, '#c73a62', 10, 10);
      px(pc, 5, 4, '#f2e8d5', 10, 3);
      px(pc, 7, 8, '#ff99b8', 2, 4);
      break;
    case 'fest_kuerbissuppe':
      drawEllipse(pc, 10, 12, 7, 4.5, '#464752');
      drawEllipse(pc, 10, 10, 5.5, 2.5, '#f5922f');
      px(pc, 9, 9, '#fff099', 2, 1);
      break;
    case 'honig_apfel_kuchen':
      drawEllipse(pc, 10, 12, 7, 4.5, '#e8a84a');
      drawEllipse(pc, 10, 9, 6, 3.5, '#fff3cf');
      drawCircle(pc, 10, 7, 2, '#e04646');
      break;
    case 'pilzpfanne':
      drawEllipse(pc, 10, 11, 6, 4.5, '#464752');
      px(pc, 15, 11, '#7d4d32', 4, 2);
      px(pc, 7, 9, '#b8764a', 3, 3);
      px(pc, 11, 10, '#f09438', 2, 2);
      break;
    case 'erdbeertoertchen':
      px(pc, 4, 12, '#e3ad62', 12, 4);
      drawEllipse(pc, 10, 10, 5.5, 2.5, '#fff7e6');
      drawCircle(pc, 10, 7, 2.8, '#e0465e');
      break;
    case 'heart':
      drawCircle(pc, 7, 8, 3.2, '#f05a74');
      drawCircle(pc, 13, 8, 3.2, '#f05a74');
      px(pc, 5, 9, '#f05a74', 10, 4);
      px(pc, 7, 13, '#f05a74', 6, 2);
      px(pc, 9, 15, '#f05a74', 2, 1);
      break;
    case 'magic_watering_can':
      px(pc, 5, 7, '#4fa8f5', 9, 8);
      px(pc, 6, 6, '#ffe878', 7, 2);
      px(pc, 14, 8, '#ffe878', 3, 2);
      px(pc, 3, 8, '#ffe878', 2, 5);
      px(pc, 8, 9, '#ffffff', 2, 2);
      break;
    case 'speaker':
      px(pc, 3, 7, '#6e452d', 4, 6);
      px(pc, 7, 4, '#f0c44d', 4, 12);
      px(pc, 13, 5, '#59c7ff', 2, 10);
      px(pc, 16, 7, '#59c7ff', 2, 6);
      break;
    case 'map':
      px(pc, 2, 3, '#fff4dc', 16, 14);
      px(pc, 3, 4, '#5fb854', 7, 6);
      px(pc, 10, 10, '#4ca146', 7, 6);
      px(pc, 3, 10, '#c79161', 7, 6);
      px(pc, 10, 4, '#4ca8e8', 7, 6);
      px(pc, 9, 3, '#7d4f32', 2, 14);
      break;
    case 'music_on':
    case 'music_off':
      px(pc, 5, 11, '#d99926', 4, 4);
      px(pc, 12, 10, '#d99926', 4, 4);
      px(pc, 8, 3, '#d99926', 2, 10);
      px(pc, 15, 2, '#d99926', 2, 10);
      px(pc, 8, 2, '#d99926', 9, 3);
      if (id === 'music_off') {
        for (let i = 2; i < 18; i++) px(pc, i, i, '#e04646', 2, 2);
      }
      break;
    case 'backpack':
      px(pc, 4, 5, '#b86c40', 12, 12);
      px(pc, 5, 6, '#c74c5b', 10, 5);
      px(pc, 5, 11, '#d99666', 10, 5);
      px(pc, 7, 2, '#7d4f32', 6, 3);
      px(pc, 9, 10, '#f5d264', 2, 3);
      break;
    case 'hand':
      px(pc, 6, 8, '#f5d0ad', 8, 8);
      px(pc, 5, 5, '#f5d0ad', 2, 5);
      px(pc, 8, 2, '#f5d0ad', 2, 7);
      px(pc, 11, 2, '#f5d0ad', 2, 7);
      px(pc, 14, 4, '#f5d0ad', 2, 5);
      break;
    case 'hammer':
      px(pc, 9, 8, '#c78c5c', 3, 10);
      px(pc, 4, 3, '#cfd6db', 13, 5);
      px(pc, 4, 7, '#8e9aa6', 13, 2);
      break;
    case 'door':
      px(pc, 4, 2, '#6e452d', 12, 16);
      px(pc, 6, 4, '#b87f52', 8, 14);
      px(pc, 11, 10, '#f5d264', 2, 2);
      break;
    case 'bed':
      px(pc, 2, 6, '#6e452d', 16, 10);
      px(pc, 3, 7, '#fff7e6', 5, 6);
      px(pc, 8, 7, '#4f8fd4', 9, 7);
      break;
    case 'star':
      px(pc, 8, 2, '#f5c242', 4, 15);
      px(pc, 2, 7, '#f5c242', 16, 4);
      px(pc, 5, 5, '#fff09c', 10, 8);
      px(pc, 5, 13, '#d9981e', 4, 4);
      px(pc, 11, 13, '#d9981e', 4, 4);
      break;
    case 'check':
      px(pc, 3, 10, '#5ec94b', 3, 3);
      px(pc, 6, 13, '#5ec94b', 3, 3);
      px(pc, 9, 10, '#5ec94b', 3, 3);
      px(pc, 12, 7, '#5ec94b', 3, 3);
      px(pc, 15, 4, '#5ec94b', 3, 3);
      break;
    case 'seed_carrot':
    case 'seed_wheat':
    case 'seed_strawberry':
    case 'seed_sunflower':
    case 'seed_pumpkin': {
      const top =
        id === 'seed_carrot' ? '#ed8a26' : id === 'seed_wheat' ? '#e8bd41' : id === 'seed_strawberry' ? '#e0465e' : '#f2c138';
      px(pc, 3, 2, '#fff5de', 14, 16);
      px(pc, 3, 2, top, 14, 4);
      px(pc, 6, 8, top, 8, 7);
      px(pc, 8, 6, '#4ea344', 4, 3);
      break;
    }
    case 'butterfly':
      drawEllipse(pc, 6, 8, 4, 4, '#70ccff');
      drawEllipse(pc, 14, 8, 4, 4, '#70ccff');
      drawEllipse(pc, 6, 13, 3, 3, '#3d91db');
      drawEllipse(pc, 14, 13, 3, 3, '#3d91db');
      px(pc, 9, 5, OUT, 2, 10);
      break;
    case 'rabbit':
      px(pc, 6, 2, '#ffffff', 3, 7);
      px(pc, 11, 2, '#ffffff', 3, 7);
      drawEllipse(pc, 10, 12, 6, 5, '#ffffff');
      px(pc, 7, 11, OUT, 2, 2);
      px(pc, 11, 11, OUT, 2, 2);
      px(pc, 9, 14, '#f294a4', 2, 1);
      break;
    case 'fx_arrow':
      px(pc, 7, 2, '#f5c242', 6, 8);
      px(pc, 8, 3, '#fff09c', 4, 6);
      px(pc, 3, 10, '#f5c242', 14, 3);
      px(pc, 5, 13, '#d9981e', 10, 2);
      px(pc, 8, 15, '#d9981e', 4, 2);
      break;
    case 'fx_sparkle':
    case 'sparkle':
      px(pc, 9, 2, '#fff09c', 2, 16);
      px(pc, 2, 9, '#fff09c', 16, 2);
      px(pc, 8, 8, '#ffffff', 4, 4);
      break;
    case 'blumenkranz':
    case 'blossom':
      drawCircle(pc, 10, 10, 6.5, '#4ea344');
      drawCircle(pc, 10, 10, 3.5, '#fff5de');
      px(pc, 8, 3, '#ff7ca6', 4, 3);
      px(pc, 14, 8, '#ffe478', 3, 4);
      px(pc, 8, 14, '#7acbff', 4, 3);
      px(pc, 3, 8, '#ff9e70', 3, 4);
      break;
    case 'gluecks_blueten_trank':
      px(pc, 8, 2, '#8c5a3c', 4, 3);
      drawCircle(pc, 10, 12, 5.8, '#fff2c2');
      drawCircle(pc, 10, 12.5, 4.4, '#ffc83d');
      px(pc, 7, 10, '#ffffff', 2, 3);
      break;
    case 'wimpelkette':
    case 'garland':
      px(pc, 2, 6, '#593622', 16, 2);
      px(pc, 2, 8, '#ff6b8b', 4, 6);
      px(pc, 8, 8, '#ffd84d', 4, 7);
      px(pc, 14, 8, '#5eb5f7', 4, 6);
      break;
    case 'bunter_schal':
      px(pc, 3, 5, '#4f99e8', 14, 5);
      px(pc, 6, 5, '#f5c242', 3, 5);
      px(pc, 12, 5, '#e04f78', 3, 5);
      px(pc, 4, 10, '#e04f78', 4, 7);
      px(pc, 4, 13, '#4f99e8', 4, 2);
      break;
    case 'kuscheldecke':
      px(pc, 3, 4, '#ff8ca8', 7, 6);
      px(pc, 10, 4, '#7acbff', 7, 6);
      px(pc, 3, 10, '#ffe478', 7, 6);
      px(pc, 10, 10, '#8ad978', 7, 6);
      break;
    case 'bell':
      px(pc, 7, 4, '#f5c242', 6, 8);
      px(pc, 4, 11, '#f5c242', 12, 3);
      px(pc, 8, 5, '#fff3a1', 2, 6);
      drawCircle(pc, 10, 15, 2, '#d9981e');
      break;
    case 'confetti':
      px(pc, 4, 3, '#ff6b8b', 3, 3);
      px(pc, 12, 4, '#5eb5f7', 3, 3);
      px(pc, 8, 8, '#ffd84d', 4, 4);
      px(pc, 4, 13, '#78db63', 3, 3);
      px(pc, 13, 12, '#b988ff', 3, 3);
      break;
    case 'berry':
      drawCircle(pc, 8, 12, 4, '#8e38a8');
      drawCircle(pc, 12, 11, 4, '#cf3e6c');
      px(pc, 8, 4, '#4ea344', 5, 4);
      break;
    case 'big_picnic_basket':
      px(pc, 4, 8, '#c98f55', 12, 9);
      px(pc, 6, 3, '#8c5a3c', 8, 5);
      px(pc, 5, 9, '#fff5de', 10, 2);
      break;
    case 'golden_rake':
      px(pc, 9, 3, '#f5c242', 2, 10);
      px(pc, 4, 12, '#f5c242', 12, 2);
      [4, 7, 10, 13].forEach((x) => px(pc, x, 14, '#d9981e', 2, 3));
      break;
    case 'meisterbaecker_abzeichen':
      px(pc, 6, 12, '#e04f58', 3, 5);
      px(pc, 11, 12, '#e04f58', 3, 5);
      drawCircle(pc, 10, 8, 5.5, '#f5c242');
      drawCircle(pc, 10, 8, 3.2, '#fff09c');
      break;
    case 'blumen_sonnenschirm':
      px(pc, 9, 10, '#8c5a3c', 2, 7);
      drawEllipse(pc, 10, 8, 7, 4, '#ff7ca6');
      px(pc, 8, 5, '#ffe478', 4, 5);
      break;
    case 'pilz_hocker':
      px(pc, 8, 10, '#f0e2c6', 4, 6);
      drawEllipse(pc, 10, 8, 6, 4, '#d95454');
      px(pc, 7, 6, '#fff8eb', 2, 2);
      break;
    case 'kaninchen_schild':
      px(pc, 9, 11, '#8c5a3c', 2, 6);
      px(pc, 4, 4, '#f2dfb8', 12, 8);
      px(pc, 8, 5, '#ffffff', 4, 5);
      break;
    case 'seerosen_laterne':
      drawEllipse(pc, 10, 13, 6, 3, '#4ea344');
      px(pc, 7, 6, '#ffef8c', 6, 6);
      px(pc, 6, 5, '#ff85b3', 8, 2);
      break;
    case 'mini_windmuehle':
      px(pc, 7, 8, '#fff5de', 6, 9);
      px(pc, 6, 6, '#c94c4c', 8, 3);
      px(pc, 3, 3, '#8c5a3c', 14, 2);
      px(pc, 9, 2, '#8c5a3c', 2, 10);
      break;
    case 'aquarium':
      px(pc, 3, 4, '#6e452d', 14, 13);
      px(pc, 4, 5, '#42b3f5', 12, 8);
      px(pc, 6, 8, '#ff994f', 4, 2);
      px(pc, 11, 10, '#ffe478', 3, 2);
      px(pc, 5, 13, '#9c663e', 10, 3);
      break;
    case 'crystal_shelf':
      px(pc, 4, 3, '#6e452d', 12, 14);
      px(pc, 5, 5, '#4c2e1f', 10, 10);
      px(pc, 6, 6, '#69d4ff', 3, 3);
      px(pc, 11, 6, '#ff85b3', 3, 3);
      px(pc, 8, 11, '#ffe478', 4, 3);
      break;
    case 'star_rug':
      drawEllipse(pc, 10, 10, 7, 5, '#415a9c');
      px(pc, 9, 7, '#ffe478', 2, 6);
      px(pc, 7, 9, '#ffe478', 6, 2);
      break;
    case 'fairy_lights':
      px(pc, 2, 6, '#593622', 16, 2);
      px(pc, 3, 8, '#ff7ca6', 3, 4);
      px(pc, 8, 9, '#ffe478', 3, 4);
      px(pc, 13, 8, '#7acbff', 3, 4);
      break;
    case 'armchair':
      px(pc, 4, 4, '#b84256', 12, 10);
      px(pc, 6, 7, '#eb8698', 8, 6);
      px(pc, 5, 14, '#6e452d', 3, 3);
      px(pc, 12, 14, '#6e452d', 3, 3);
      break;
    case 'pet_bed':
      drawEllipse(pc, 10, 11, 7, 5, '#c96f4b');
      drawEllipse(pc, 10, 11, 4.5, 3, '#ffe8b8');
      break;
    case 'sticker_album':
      px(pc, 3, 2, '#9e546d', 14, 16);
      px(pc, 4, 3, '#fff3dc', 12, 14);
      px(pc, 6, 5, '#f5c242', 4, 4);
      px(pc, 11, 5, '#5ec94b', 4, 4);
      px(pc, 6, 10, '#4fa8f5', 4, 4);
      px(pc, 11, 10, '#f05a74', 4, 4);
      break;
    case 'pony':
      px(pc, 4, 8, '#a6683c', 12, 6);
      px(pc, 12, 4, '#a6683c', 5, 6);
      px(pc, 5, 14, '#7d4a26', 2, 4);
      px(pc, 13, 14, '#7d4a26', 2, 4);
      px(pc, 10, 5, '#5c3318', 3, 5);
      px(pc, 2, 9, '#5c3318', 3, 5);
      px(pc, 15, 6, OUT, 1, 1);
      break;
    case 'season_spring':
      drawCircle(pc, 10, 10, 5.5, '#ff9ec2');
      drawCircle(pc, 10, 10, 2.5, '#ffe878');
      break;
    case 'season_summer':
      drawCircle(pc, 10, 10, 5, '#ffc83d');
      px(pc, 9, 2, '#ffc83d', 2, 2);
      px(pc, 9, 16, '#ffc83d', 2, 2);
      px(pc, 2, 9, '#ffc83d', 2, 2);
      px(pc, 16, 9, '#ffc83d', 2, 2);
      break;
    case 'season_autumn':
      drawEllipse(pc, 10, 10, 5, 6.5, '#e87638');
      px(pc, 9, 4, '#ffba52', 2, 9);
      px(pc, 9, 15, '#6e452d', 2, 3);
      break;
    case 'season_winter':
      px(pc, 9, 2, '#9ce0ff', 2, 16);
      px(pc, 2, 9, '#9ce0ff', 16, 2);
      px(pc, 5, 5, '#ffffff', 10, 2);
      px(pc, 5, 13, '#ffffff', 10, 2);
      break;
    case 'animal_pig':
      drawEllipse(pc, 10, 11, 6.5, 5, '#ffa6b8');
      px(pc, 7, 10, '#e36b87', 6, 3);
      px(pc, 6, 5, '#ffa6b8', 3, 3);
      px(pc, 11, 5, '#ffa6b8', 3, 3);
      px(pc, 8, 11, OUT, 1, 1);
      px(pc, 11, 11, OUT, 1, 1);
      break;
    case 'animal_goat':
      drawEllipse(pc, 10, 12, 6, 4.5, '#e8e4dc');
      px(pc, 6, 4, '#7d6c5d', 2, 4);
      px(pc, 12, 4, '#7d6c5d', 2, 4);
      px(pc, 7, 7, '#f5f2eb', 6, 5);
      px(pc, 8, 9, OUT, 1, 1);
      px(pc, 11, 9, OUT, 1, 1);
      break;
    case 'animal_hedgehog':
      drawEllipse(pc, 10, 12, 6.5, 4.5, '#7a543c');
      drawEllipse(pc, 12, 12, 4, 3.5, '#e3be96');
      px(pc, 14, 11, OUT, 1, 1);
      px(pc, 16, 12, '#3d281c', 1, 1);
      break;
    case 'animal_fawn':
      drawEllipse(pc, 10, 12, 6, 5, '#c9854b');
      px(pc, 7, 4, '#c9854b', 2, 5);
      px(pc, 11, 4, '#c9854b', 2, 5);
      px(pc, 7, 10, '#fff5de', 2, 2);
      px(pc, 11, 10, '#fff5de', 2, 2);
      px(pc, 9, 13, '#3d281c', 2, 1);
      break;
    case 'animal_owl':
      drawEllipse(pc, 10, 11, 5.5, 6.5, '#f2f7fc');
      px(pc, 6, 7, '#ffe878', 3, 3);
      px(pc, 11, 7, '#ffe878', 3, 3);
      px(pc, 7, 8, OUT, 1, 1);
      px(pc, 12, 8, OUT, 1, 1);
      px(pc, 9, 10, '#e89d41', 2, 2);
      break;
    case 'hoe':
      // Crisp wooden handle + curved iron garden hoe blade
      for (let i = 0; i < 11; i++) px(pc, 4 + i, 15 - i, '#a86e3e', 2, 2);
      px(pc, 11, 3, '#b8c4cf', 6, 3);
      px(pc, 15, 5, '#8a98a6', 3, 5);
      px(pc, 12, 4, '#eef5fa', 4, 1);
      break;
    case 'save_floppy':
      // Warm cozy wooden/blue pixel save diskette
      px(pc, 3, 3, '#3b73b8', 14, 14);
      px(pc, 4, 3, '#5390d9', 12, 12);
      px(pc, 6, 3, '#d7e2ec', 7, 5);
      px(pc, 10, 4, '#6a7d8f', 2, 3);
      px(pc, 5, 10, '#fff4dc', 10, 6);
      px(pc, 6, 12, '#d17843', 8, 1);
      px(pc, 6, 14, '#7d5034', 6, 1);
      break;
    default:
      drawCircle(pc, 10, 10, 5, '#f5c242');
  }
  addOutline(pc, OUT);
  return pc.canvas;
}

export function registerCustomStorySprites(textures: Phaser.Textures.TextureManager): void {
  // Bibo
  registerTexture(textures, 'bibo_0', makeBiboFrame('idle0'));
  registerTexture(textures, 'bibo_1', makeBiboFrame('idle1'));
  registerTexture(textures, 'bibo_blink', makeBiboFrame('blink'));
  const biboWave = makeBiboFrame('wave');
  registerTexture(textures, 'bibo_wave', biboWave);
  storeCustomIcon('portrait_bibo', biboWave, textures, true);

  // Brumm (Carpenter Bear)
  registerTexture(textures, 'brumm_0', makeBrummFrame('idle0'));
  registerTexture(textures, 'brumm_1', makeBrummFrame('idle1'));
  registerTexture(textures, 'brumm_blink', makeBrummFrame('blink'));
  const brummWave = makeBrummFrame('wave');
  registerTexture(textures, 'brumm_wave', brummWave);
  storeCustomIcon('portrait_brumm', brummWave, textures, true);

  // Frida (Badger Baker)
  registerTexture(textures, 'frida_0', makeFridaFrame('idle0'));
  registerTexture(textures, 'frida_1', makeFridaFrame('idle1'));
  registerTexture(textures, 'frida_blink', makeFridaFrame('blink'));
  const fridaWave = makeFridaFrame('wave');
  registerTexture(textures, 'frida_wave', fridaWave);
  storeCustomIcon('portrait_frida', fridaWave, textures, true);

  // Pip (Squirrel Messenger — default + scarf variant after sq6)
  registerTexture(textures, 'pip_0', makePipFrame('idle0', false));
  registerTexture(textures, 'pip_1', makePipFrame('idle1', false));
  registerTexture(textures, 'pip_blink', makePipFrame('blink', false));
  const pipWave = makePipFrame('wave', false);
  registerTexture(textures, 'pip_wave', pipWave);
  storeCustomIcon('portrait_pip', pipWave, textures, true);

  registerTexture(textures, 'pip_scarf_0', makePipFrame('idle0', true));
  registerTexture(textures, 'pip_scarf_1', makePipFrame('idle1', true));
  registerTexture(textures, 'pip_scarf_blink', makePipFrame('blink', true));
  const pipScarfWave = makePipFrame('wave', true);
  registerTexture(textures, 'pip_scarf_wave', pipScarfWave);
  storeCustomIcon('portrait_pip_scarf', pipScarfWave, textures, true);

  // Animal & Zauberbaum portraits
  storeCustomIcon('portrait_mila', makeMilaPortrait(), textures, true);
  storeCustomIcon('portrait_lotta', makeLottaPortrait(), textures, true);
  storeCustomIcon('portrait_quaki', makeQuakiPortrait(), textures, true);
  storeCustomIcon('portrait_zauberbaum', makeZauberbaumPortrait(), textures, true);

  // Zauberbaum
  registerTexture(textures, 'bldg_zauberbaum_sleeping', makeZauberbaum(false));
  registerTexture(textures, 'bldg_zauberbaum_blooming', makeZauberbaum(true));

  // Interior tiles & furniture (Wohnhaus + Tierstall + Werkstatt + Backstube)
  for (let i = 0; i < 4; i++) {
    registerTexture(textures, `int_plank_${i}`, makeInteriorPlank(i));
  }
  registerTexture(textures, 'int_wall_top', makeInteriorWall('top'));
  registerTexture(textures, 'int_wall_mid', makeInteriorWall('mid'));
  registerTexture(textures, 'int_wall_base', makeInteriorWall('base'));
  registerTexture(textures, 'int_fireplace', makeFireplace());
  registerTexture(textures, 'int_bed', makeCozyBed());
  registerTexture(textures, 'int_bookcase', makeBookcase());
  registerTexture(textures, 'int_table', makeDiningTable());
  registerTexture(textures, 'int_rug', makeBraidedRug());
  registerTexture(textures, 'int_window', makeHouseWindow());
  registerTexture(textures, 'int_plant', makePottedPlant());
  registerTexture(textures, 'int_hay_nest', makeHayNest(false));
  registerTexture(textures, 'int_hay_nest_egg', makeHayNest(true));
  registerTexture(textures, 'int_straw_corner', makeStrawCorner(false));
  registerTexture(textures, 'int_straw_corner_wool', makeStrawCorner(true));
  registerTexture(textures, 'int_workbench', makeWorkbench());
  registerTexture(textures, 'int_blueprint_board', makeBlueprintBoard());
  registerTexture(textures, 'int_stone_oven', makeStoneOven());
  registerTexture(textures, 'int_cauldron', makeCauldron());
  registerTexture(textures, 'int_pantry_shelf', makePantryShelf());

  // M2 World Props
  registerTexture(textures, 'bldg_stufe_broken', makeGartenstufe(false));
  registerTexture(textures, 'bldg_stufe_fixed', makeGartenstufe(true));
  registerTexture(textures, 'bldg_broken_fence', makeFenceGap(false));
  registerTexture(textures, 'bldg_fixed_fence', makeFenceGap(true));
  registerTexture(textures, 'bldg_broken_bridge', makeBridge(false));
  registerTexture(textures, 'bldg_fixed_bridge', makeBridge(true));
  storeCustomIcon('vogelhaus', makeBirdhouse(), textures, true);
  storeCustomIcon('kleines_holzboot', makeWoodBoat(), textures, true);
  registerTexture(textures, 'bldg_blue_bird_0', makeBlueBird(true));
  registerTexture(textures, 'bldg_blue_bird_1', makeBlueBird(false));
  storeCustomIcon('sparkle_pebble', makeSparklePebble(), textures, true);
  storeCustomIcon('pond_water', makePondWaterIcon(), textures, true);

  // M3 World Props (Blumenhügel, Beerenpfad, Picknickwiese & Hoffest)
  registerTexture(textures, 'bldg_basteltisch', makeBasteltisch());
  registerTexture(textures, 'bldg_bluetentor', makeBluetentor());
  registerTexture(textures, 'bldg_festtafel_empty', makeFesttafel('empty'));
  registerTexture(textures, 'bldg_festtafel_soup', makeFesttafel('soup'));
  registerTexture(textures, 'bldg_festtafel_full', makeFesttafel('full'));
  registerTexture(textures, 'bldg_party_bell', makePartyBell());
  registerTexture(textures, 'bldg_wimpelkette', makeWimpelkette());
  registerTexture(textures, 'bldg_holzlaterne', makeHolzlaterne());
  registerTexture(textures, 'bldg_sonnenschirm', makeSonnenschirm());
  registerTexture(textures, 'bldg_kuscheldecke', makeKuscheldecke());
  registerTexture(textures, 'bldg_pilz_hocker', makePilzHocker());
  registerTexture(textures, 'bldg_meister_abzeichen', makeMeisterAbzeichen());
  registerTexture(textures, 'bldg_red_toadstool', makeRedToadstool());

  // M4A House Upgrades, Aquarium, Crystal Shelf & Cave Tiles
  registerTexture(textures, 'int_aquarium', makeAquarium());
  registerTexture(textures, 'int_crystal_shelf', makeCrystalShelf());
  registerTexture(textures, 'int_kitchen_counter', makeKitchenCounter());
  registerTexture(textures, 'int_play_corner', makePlayCorner());
  registerTexture(textures, 'int_loft_stairs', makeLoftStairs());
  registerTexture(textures, 'int_star_rug', makeStarRug());
  registerTexture(textures, 'int_fairy_lights', makeFairyLights());
  registerTexture(textures, 'int_armchair', makeArmchair());
  registerTexture(textures, 'int_pet_bed', makePetBed());
  for (let i = 0; i < 4; i++) {
    registerTexture(textures, `cave_floor_${i}`, makeCaveFloorTile(i));
  }
  registerTexture(textures, 'cave_wall_top', makeCaveWallTile('top'));
  registerTexture(textures, 'cave_wall_mid', makeCaveWallTile('mid'));
  registerTexture(textures, 'cave_wall_base', makeCaveWallTile('base'));
  registerTexture(textures, 'cave_water', makeCaveWaterTile());

  // M4BFX, Greenhouse & Treehouse Interiors
  registerTexture(textures, 'fx_heart', (() => {
    const pc = createPixelCanvas(14, 13);
    drawCircle(pc, 4.5, 4.5, 3.0, '#ff5c7c');
    drawCircle(pc, 9.5, 4.5, 3.0, '#ff5c7c');
    px(pc, 2, 5, '#ff5c7c', 10, 3);
    px(pc, 4, 8, '#ff5c7c', 6, 2);
    px(pc, 5.5, 10, '#ff5c7c', 3, 1);
    px(pc, 3, 3, '#ffc2cf', 2, 2);
    addOutline(pc, '#691e30');
    return pc.canvas;
  })());
  registerTexture(textures, 'fx_dig_spot', (() => {
    const pc = createPixelCanvas(20, 16);
    drawEllipse(pc, 10, 10, 7.5, 4.2, '#7d5232');
    drawEllipse(pc, 10, 9.5, 5.5, 2.8, '#a67247');
    px(pc, 5, 7, '#ffe878', 2, 2);
    px(pc, 13, 5, '#fff6b8', 2, 4);
    px(pc, 12, 6, '#fff6b8', 4, 2);
    px(pc, 8, 10, '#593622', 4, 1);
    return pc.canvas;
  })());
  registerTexture(textures, 'fx_untilled_plot', (() => {
    const pc = createPixelCanvas(16, 16);
    // Warm subtle garden-bed corner pegs & faint earth flecks so Levi sees where to hoe!
    px(pc, 1, 1, 'rgba(130, 88, 48, 0.72)', 3, 1);
    px(pc, 1, 1, 'rgba(130, 88, 48, 0.72)', 1, 3);
    px(pc, 12, 1, 'rgba(130, 88, 48, 0.72)', 3, 1);
    px(pc, 14, 1, 'rgba(130, 88, 48, 0.72)', 1, 3);
    px(pc, 1, 14, 'rgba(130, 88, 48, 0.72)', 3, 1);
    px(pc, 1, 12, 'rgba(130, 88, 48, 0.72)', 1, 3);
    px(pc, 12, 14, 'rgba(130, 88, 48, 0.72)', 3, 1);
    px(pc, 14, 12, 'rgba(130, 88, 48, 0.72)', 1, 3);
    px(pc, 5, 6, 'rgba(145, 100, 56, 0.42)', 2, 1);
    px(pc, 9, 10, 'rgba(145, 100, 56, 0.42)', 2, 1);
    px(pc, 7, 4, 'rgba(235, 224, 150, 0.35)', 2, 1);
    return pc.canvas;
  })());
  for (let i = 0; i < 3; i++) {
    registerTexture(textures, `gh_floor_${i}`, (() => {
      const pc = createPixelCanvas(16, 16);
      px(pc, 0, 0, '#d9d0be', 16, 16);
      px(pc, 1, 1, i === 0 ? '#e8e0cf' : i === 1 ? '#e0d6c2' : '#d6ccb8', 14, 14);
      px(pc, 0, 7, '#b5aa96', 16, 1);
      px(pc, 7, 0, '#b5aa96', 1, 16);
      if (i === 2) { px(pc, 3, 3, '#8ad978', 2, 2); px(pc, 11, 10, '#72c261', 2, 2); }
      return pc.canvas;
    })());
    registerTexture(textures, `th_floor_${i}`, (() => {
      const pc = createPixelCanvas(16, 16);
      px(pc, 0, 0, '#8f5f38', 16, 16);
      px(pc, 0, 1, i === 0 ? '#bd8655' : i === 1 ? '#b37c4c' : '#a87245', 16, 6);
      px(pc, 0, 9, i === 1 ? '#bd8655' : '#b37c4c', 16, 6);
      px(pc, 2, 3, '#734826', 2, 1);
      px(pc, 11, 11, '#734826', 2, 1);
      return pc.canvas;
    })());
  }
  registerTexture(textures, 'gh_wall_top', (() => {
    const pc = createPixelCanvas(16, 16);
    px(pc, 0, 0, '#8ed9eb', 16, 16);
    px(pc, 2, 2, '#c8f2fa', 12, 12);
    px(pc, 0, 0, '#4f7a64', 16, 2);
    px(pc, 0, 0, '#4f7a64', 1, 16);
    px(pc, 15, 0, '#4f7a64', 1, 16);
    px(pc, 3, 4, '#ffffff', 2, 5);
    return pc.canvas;
  })());
  registerTexture(textures, 'gh_wall_base', (() => {
    const pc = createPixelCanvas(16, 16);
    px(pc, 0, 0, '#6e997a', 16, 16);
    px(pc, 0, 0, '#4f7a64', 16, 2);
    px(pc, 0, 10, '#806e5c', 16, 6);
    px(pc, 3, 3, '#a4e396', 4, 4);
    px(pc, 10, 4, '#88d479', 3, 4);
    return pc.canvas;
  })());
  registerTexture(textures, 'th_wall_top', (() => {
    const pc = createPixelCanvas(16, 16);
    px(pc, 0, 0, '#734826', 16, 16);
    px(pc, 1, 2, '#8c5a32', 14, 12);
    px(pc, 0, 0, '#4a2e18', 16, 2);
    px(pc, 0, 8, '#4a2e18', 16, 1);
    return pc.canvas;
  })());
  registerTexture(textures, 'th_wall_base', (() => {
    const pc = createPixelCanvas(16, 16);
    px(pc, 0, 0, '#7d4f2d', 16, 16);
    px(pc, 0, 0, '#4a2e18', 16, 2);
    px(pc, 0, 13, '#5c381f', 16, 3);
    px(pc, 3, 4, '#9c663e', 10, 7);
    return pc.canvas;
  })());
  registerTexture(textures, 'int_telescope', (() => {
    const pc = createPixelCanvas(28, 36);
    px(pc, 12, 16, '#5e3824', 3, 18);
    px(pc, 6, 30, '#5e3824', 14, 3);
    px(pc, 8, 22, '#7d4f32', 3, 10);
    px(pc, 17, 22, '#7d4f32', 3, 10);
    px(pc, 6, 10, '#d9981e', 16, 6);
    px(pc, 18, 8, '#ffe478', 7, 6);
    px(pc, 23, 9, '#7acbff', 3, 4);
    addOutline(pc, OUT);
    return pc.canvas;
  })());
  registerTexture(textures, 'int_beanbag', (() => {
    const pc = createPixelCanvas(28, 22);
    drawEllipse(pc, 14, 13, 11, 7.5, '#e8687a');
    drawEllipse(pc, 14, 11, 8, 4.8, '#ff9eb0');
    px(pc, 10, 8, '#ffd4dd', 5, 2);
    addOutline(pc, OUT);
    return pc.canvas;
  })());
  registerTexture(textures, 'int_sticker_board', (() => {
    const pc = createPixelCanvas(42, 30);
    px(pc, 2, 2, '#6e452d', 38, 26);
    px(pc, 5, 5, '#e8c492', 32, 20);
    px(pc, 8, 8, '#ff7ca6', 7, 6);
    px(pc, 18, 7, '#ffe478', 6, 6);
    px(pc, 27, 8, '#7acbff', 7, 6);
    px(pc, 11, 17, '#8ad978', 8, 6);
    px(pc, 23, 16, '#c78cff', 7, 6);
    addOutline(pc, OUT);
    return pc.canvas;
  })());

  // Crisp UI & crafting icons
  const uiKeys = [
    'holzbrett', 'zaun_set', 'fence', 'brueckenbalken_pack', 'bridge', 'holzlaterne',
    'karotten_muffin', 'beerenmarmelade', 'fest_kuerbissuppe', 'honig_apfel_kuchen',
    'pilzpfanne', 'erdbeertoertchen', 'heart', 'magic_watering_can',
    'blumenkranz', 'gluecks_blueten_trank', 'wimpelkette', 'bunter_schal', 'kuscheldecke',
    'bell', 'garland', 'confetti', 'blossom', 'berry',
    'big_picnic_basket', 'golden_rake', 'meisterbaecker_abzeichen',
    'blumen_sonnenschirm', 'pilz_hocker', 'kaninchen_schild', 'seerosen_laterne', 'mini_windmuehle',
    'aquarium', 'crystal_shelf', 'star_rug', 'fairy_lights', 'armchair', 'pet_bed',
    'sticker_album', 'pony', 'season_spring', 'season_summer', 'season_autumn', 'season_winter',
    'animal_pig', 'animal_goat', 'animal_hedgehog', 'animal_fawn', 'animal_owl', 'hoe',
    'speaker', 'map', 'music_on', 'music_off', 'backpack', 'hand', 'save_floppy',
    'hammer', 'door', 'bed', 'star', 'check', 'butterfly', 'rabbit',
    'seed_carrot', 'seed_wheat', 'seed_strawberry', 'seed_sunflower', 'seed_pumpkin',
    'fx_arrow', 'fx_sparkle', 'sparkle',
  ];
  for (const k of uiKeys) {
    storeCustomIcon(k, makeSimpleIcon(k), textures, true);
  }
}
