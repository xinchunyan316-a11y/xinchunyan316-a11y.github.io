const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const bytes = (name) => fs.statSync(path.join(root, name)).size;

test('interactive directory keeps its JavaScript payload small', () => {
  const files = ['nintendo-3ds-website/stickers.js', 'nintendo-3ds-website/outer-decals.js'];
  for (const file of files) {
    assert.ok(bytes(file) < 100_000, `${file} is ${bytes(file)} bytes`);
  }
});

test('computer dependencies load from the same site', () => {
  const html = fs.readFileSync(path.join(root, 'nintendo-3ds-website/index.html'), 'utf8');
  assert.ok(html.includes('src="vendor/three.r128.min.js"'));
  assert.ok(html.includes('src="vendor/JsBarcode.3.11.6.all.min.js"'));
  assert.ok(bytes('nintendo-3ds-website/vendor/three.r128.min.js') > 500_000);
  assert.ok(bytes('nintendo-3ds-website/vendor/JsBarcode.3.11.6.all.min.js') > 50_000);
});

test('the long Dingdong gallery image uses a screen-sized source', () => {
  const html = fs.readFileSync(path.join(root, 'nintendo-3ds-website/portfolio-2.html'), 'utf8');
  const image = html.match(/<img[^>]+alt="叮咚买菜项目设计目标与体验框架"[^>]*>/)?.[0];
  assert.ok(image, 'the gallery image must remain available');
  const width = Number(image.match(/width="(\d+)"/)?.[1]);
  const height = Number(image.match(/height="(\d+)"/)?.[1]);
  assert.ok(width <= 2500 && height <= 6000, `decoded image is ${width} × ${height}`);
});

test('the first Dingdong gallery image is quick to download', () => {
  const html = fs.readFileSync(path.join(root, 'nintendo-3ds-website/portfolio-2.html'), 'utf8');
  const image = html.match(/<img[^>]+fetchpriority="high"[^>]*>/)?.[0];
  assert.ok(image, 'the first image must remain available');
  const source = image.match(/src="([^"]+)"/)?.[1].split('?')[0];
  assert.ok(source && bytes(`nintendo-3ds-website/${source}`) < 2_000_000);
});
