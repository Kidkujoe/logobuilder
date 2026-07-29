// Rasteriser for the export matrix. Requires: npm install sharp
//
// sharp is the one SVG->PNG path that installs cleanly everywhere (prebuilt librsvg,
// no system libraries). See references/toolchain.md for why the classics aren't assumed.
//
// Usage from a build script:
//   const { png, pngWide, jpg, tinyProof, sheet } = require('./raster');
//
// Or from the command line, for a quick look:
//   node raster.js proof mark.svg out.png 16     # 16px render, blown up 9x to inspect
//   node raster.js png   mark.svg out.png 512

const sharp = require('sharp');
const fs = require('fs');

const load = (svgPath) => sharp(fs.readFileSync(svgPath), { density: 1200 });
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

/** Square render, contained, transparent unless `bg` is given. */
async function png(svgPath, out, size, { bg = null } = {}) {
  let p = load(svgPath).resize(size, size, { fit: 'contain', background: TRANSPARENT });
  if (bg) p = p.flatten({ background: bg });
  await p.png().toFile(out);
  return out;
}

/** Width-driven render — use for lockups, which are not square. */
async function pngWide(svgPath, out, width, { bg = null } = {}) {
  let p = load(svgPath).resize({ width });
  if (bg) p = p.flatten({ background: bg });
  await p.png().toFile(out);
  return out;
}

async function jpg(svgPath, out, width, bg) {
  await load(svgPath).resize({ width }).flatten({ background: bg })
    .jpeg({ quality: 92 }).toFile(out);
  return out;
}

/**
 * Render at the real target size, then blow it up with nearest-neighbour.
 *
 * This is the only honest way to judge a 16px mark: a 16px PNG is too small to
 * look at, and a 160px render is a different picture. Scaling the actual raster
 * shows you the pixels a user gets.
 */
async function tinyProof(svgPath, out, size, zoom = 9) {
  const tmp = out.replace(/\.png$/, `_raw${size}.png`);
  await png(svgPath, tmp, size, { bg: '#ffffff' });
  await sharp(tmp).resize(size * zoom, size * zoom, { kernel: 'nearest' }).png().toFile(out);
  fs.unlinkSync(tmp);
  return out;
}

/** Composite a contact sheet so several renders can be judged in one look. */
async function sheet(out, tiles, { width, height, bg = { r: 255, g: 255, b: 255 } }) {
  await sharp({ create: { width, height, channels: 3, background: bg } })
    .composite(tiles).png().toFile(out);
  return out;
}

module.exports = { png, pngWide, jpg, tinyProof, sheet, sharp };

if (require.main === module) {
  const [cmd, src, out, size] = process.argv.slice(2);
  const n = parseInt(size || '512', 10);
  const run = { proof: () => tinyProof(src, out, n), png: () => png(src, out, n, { bg: '#fff' }) };
  if (!run[cmd]) {
    console.error('usage: node raster.js <proof|png> <in.svg> <out.png> <size>');
    process.exit(1);
  }
  run[cmd]().then((p) => console.log('wrote', p));
}
