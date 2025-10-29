import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const brand = {
  bg: '#016A5D',
  fg: '#FFFFFF',
  name: 'SkyeScraper'
};

function svgFor(size, label) {
  const fontSize = Math.round(size * 0.12);
  return `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="100%" height="100%" fill="${brand.bg}"/>
    <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle"
      font-family="Montserrat, Arial, sans-serif" font-size="${fontSize}" fill="${brand.fg}" font-weight="700">${brand.name}</text>
    <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle"
      font-family="Montserrat, Arial, sans-serif" font-size="${Math.round(fontSize*0.6)}" fill="${brand.fg}" opacity="0.9">${label}</text>
  </svg>`;
}

async function createPng(filename, size, label) {
  const svg = svgFor(size, label);
  const outPath = path.join(publicDir, filename);
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${outPath} (${size}x${size})`);
}

(async () => {
  try {
    // Splash placeholders
    await createPng('splash.png', 2732, 'SPLASH'); // iOS base
    await createPng('splash-android.png', 1920, 'SPLASH'); // Android base

    // Icon placeholders
    await createPng('icon-512.png', 512, 'ICON');
    await createPng('icon-192.png', 192, 'ICON');
    await createPng('icon-180.png', 180, 'ICON');

    console.log('All placeholder assets generated in public/.');
  } catch (err) {
    console.error('Failed to generate assets:', err);
    process.exit(1);
  }
})();


