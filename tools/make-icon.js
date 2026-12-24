// DeAmbient Music: twilight landscape and beamed notes, rendered at 4x for clean edges.
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const S = 117;
const raw = Buffer.alloc((S * 4 + 1) * S);
function pixel(x, y) {
  // Off-white notes above overlapping mountain ridges.
  const edge = 151 - (x - 183) * .245;
  const head = (cx, cy) => ((x - cx) / 51) ** 2 + ((y - cy + .25 * (x - cx)) / 38) ** 2 < 1;
  if ((x >= 181 && x < 398 && y >= edge && y <= edge + 54) ||
      (x >= 181 && x < 218 && y >= edge && y < 340) ||
      (x >= 361 && x < 398 && y >= edge && y < 296) ||
      head(167, 352) || head(347, 308)) return [255, 250, 225];
  if (y > 384 + 50 * Math.sin(x / 106 - .5)) return [6, 40, 56];
  if (y > 340 + 61 * Math.cos(x / 110 + .75)) return [11, 79, 91];
  if (y > 286 + 50 * Math.sin(x / 71 - 2.2)) return [33, 153, 145];
  if (Math.hypot(x - 105, y - 194) < 65) return [255, 184 + 48 * (y - 120) / 148, 105];
  const glow = Math.exp(-((x - 96) ** 2 + (y - 200) ** 2) / 53000);
  return [10 + 54 * glow, 36 + 91 * glow + .13 * y, 61 + 59 * glow + .12 * y];
}
for (let y = 0; y < S; y++) {
  for (let x = 0; x < S; x++) {
    const o = y * (S * 4 + 1) + 1 + x * 4;
    const samples = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      samples.push(pixel((x + (i + .5) / 4) * 512 / S, (y + (j + .5) / 4) * 512 / S));
    }
    for (let c = 0; c < 3; c++) raw[o + c] = Math.round(samples.reduce((sum, p) => sum + p[c], 0) / samples.length);
    raw[o + 3] = 255;
  }
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))
]);
const out = path.join(__dirname, '..', 'ambiente', 'music-191.png');
fs.writeFileSync(out, png);
// Some sideloaders look up icon.png independently of the widget manifest.
fs.writeFileSync(path.join(path.dirname(out), 'icon.png'), png);
console.log('icon:', out);
