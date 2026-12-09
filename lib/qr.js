// Small QR code generator (byte mode, error correction M, versions 1-6 = up to 106 characters). Used for the invoice verification code.
const CAP = [16, 28, 44, 64, 86, 108];                                    // data codewords per version (level M)
const EC = [[10, [[1, 16]]], [16, [[1, 28]]], [26, [[1, 44]]], [18, [[2, 32]]], [24, [[2, 43]]], [16, [[4, 27]]]];
const ALIGN = [null, [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];
const EXP = new Array(512), LOG = new Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function rsEncode(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const next = new Array(g.length + 1).fill(0); g.forEach((c, j) => { next[j] ^= c; next[j + 1] ^= mul(c, EXP[i]); }); g = next; }
  const r = new Array(n).fill(0);
  for (const d of data) { const f = d ^ r.shift(); r.push(0); if (f) for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); }
  return r;
}
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)], v = CAP.findIndex(c => c >= bytes.length + 2);
  if (v < 0) throw new Error('QR text too long');
  const bits = []; const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(b => put(b, 8));
  for (let i = 0; i < 4 && bits.length < CAP[v] * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  for (let p = 0xec; bits.length < CAP[v] * 8; p ^= 0xec ^ 0x11) put(p, 8);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  const [ecn, groups] = EC[v], blocks = []; let at = 0;
  for (const [n, len] of groups) for (let i = 0; i < n; i++) { const d = cw.slice(at, at + len); at += len; blocks.push([d, rsEncode(d, ecn)]); }
  const out = []; const maxd = Math.max(...blocks.map(b => b[0].length));
  for (let i = 0; i < maxd; i++) for (const b of blocks) if (i < b[0].length) out.push(b[0][i]);
  for (let i = 0; i < ecn; i++) for (const b of blocks) out.push(b[1][i]);

  const size = 17 + 4 * (v + 1), m = Array.from({ length: size }, () => new Array(size).fill(false)), fn = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < size && y < size) { m[y][x] = d; fn[y][x] = true; } };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); }
  if (ALIGN[v]) { const [a, b] = ALIGN[v]; for (const cy of [a, b]) for (const cx of [a, b]) { if ((cx === a && cy === a) || (cx === a && cy === b) || (cx === b && cy === a)) continue; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); } }
  const format = mask => { // level M = 00
    let rem = mask; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const f = ((mask << 10) | rem) ^ 0x5412, g = i => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true);
  };
  format(0);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert; if (!fn[y][x] && k < out.length * 8) { m[y][x] = ((out[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; } } }
  const MASK = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
  const penalty = g => {
    let p = 0, dark = 0;
    for (let y = 0; y < size; y++) for (let t = 0; t < 2; t++) { let run = 1; for (let x = 1; x < size; x++) { const a = t ? g[x][y] : g[y][x], b = t ? g[x - 1][y] : g[y][x - 1]; if (a === b) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
    for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) if (g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) p += 3;
    for (const r of g) for (const c of r) if (c) dark++;
    return p + Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  };
  let best = null, bestP = Infinity;
  for (let mk = 0; mk < 8; mk++) {
    const g = m.map((r, y) => r.map((c, x) => !fn[y][x] && MASK[mk](x, y) ? !c : c)), pen = penalty(g);
    if (pen < bestP) { bestP = pen; best = { g, mk }; }
  }
  const final = best.g; format(best.mk); // draw the real format bits for the chosen mask on top
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (fn[y][x]) final[y][x] = m[y][x];
  return final;
}
// SVG (dark modules as one path), with the 4-module quiet zone scanners expect.
export function qrSvg(text, px = 120, color = '#000') {
  const g = qrMatrix(text), n = g.length, q = 4; let d = '';
  g.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + q} ${y + q}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 2 * q} ${n + 2 * q}" width="${px}" height="${px}" shape-rendering="crispEdges" role="img" aria-label="QR code to verify this invoice"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="${color}"/></svg>`;
}
