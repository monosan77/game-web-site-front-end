// ファビコン・ホーム画面用のアイコンを、ヘッダーのロゴ（components/layout/Logo.tsx）と同じ見た目で作る。
// ロゴの色や形を変えたら、このスクリプトも合わせて直し、実行し直す: node scripts/generate-icons.mjs
//
// 作るもの:
//   src/app/icon.svg            ブラウザのタブ（新しいブラウザ）
//   src/app/favicon.ico         ブラウザのタブ（古いブラウザ・検索結果）。ALB のヘルスチェックも見ているので消さない
//   src/app/apple-icon.png      iPhone の「ホーム画面に追加」（iOS が角を丸めるため四角いまま）
//   public/icons/icon-*.png     Android の「ホーム画面に追加」（src/app/manifest.ts）
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// ロゴと同じグラデーション（135deg, rgb(43,127,255) → rgb(79,57,246)）
const GRADIENT_FROM = "#2b7fff";
const GRADIENT_TO = "#4f39f6";

// lucide-react の Gamepad2（24×24）
const GAMEPAD = `
  <line x1="6" x2="10" y1="11" y2="11"/>
  <line x1="8" x2="8" y1="9" y2="13"/>
  <line x1="15" x2="15.01" y1="12" y2="12"/>
  <line x1="18" x2="18.01" y1="10" y2="10"/>
  <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>`;

/**
 * @param {object} options
 * @param {boolean} options.rounded 角を丸めるか（ロゴは 36px に対して 16px）
 * @param {number} options.iconScale アイコンの大きさ（四角に対する割合。ロゴは 0.5）
 * @param {number} options.strokeWidth 線の太さ（24×24 での値。ロゴは 2）
 */
function svg({ rounded, iconScale, strokeWidth }) {
  const size = 512;
  const radius = rounded ? (size * 16) / 36 : 0;
  const icon = size * iconScale;
  const offset = (size - icon) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${GRADIENT_FROM}"/>
      <stop offset="1" stop-color="${GRADIENT_TO}"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#g)"/>
  <svg x="${offset}" y="${offset}" width="${icon}" height="${icon}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${GAMEPAD}
  </svg>
</svg>
`;
}

// ロゴのまま（大きく表示されるもの）
const LOGO = svg({ rounded: true, iconScale: 0.5, strokeWidth: 2 });
// タブ用。16px でも潰れないよう、アイコンを大きく・線を太くする
const FAVICON = svg({ rounded: true, iconScale: 0.66, strokeWidth: 2.4 });
// 四角いまま（iOS や Android が自分で角を丸める・切り抜く）。切り抜かれても欠けないよう、アイコンは小さめ
const SQUARE = svg({ rounded: false, iconScale: 0.5, strokeWidth: 2 });

function png(source, size) {
  return sharp(Buffer.from(source), { density: 300 }).resize(size, size).png().toBuffer();
}

// PNG をそのまま入れた ICO（どのブラウザでも読める）
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...images.map((image) => image.data)]);
}

async function write(path, data) {
  const full = join(root, path);
  await mkdir(dirname(full), { recursive: true });
  await writeFile(full, data);
  console.log(`作成: ${path}`);
}

await write("src/app/icon.svg", FAVICON);
await write(
  "src/app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(FAVICON, size) })))),
);
await write("src/app/apple-icon.png", await png(SQUARE, 180));
await write("public/icons/icon-192.png", await png(LOGO, 192));
await write("public/icons/icon-512.png", await png(LOGO, 512));
await write("public/icons/icon-maskable-512.png", await png(SQUARE, 512));
