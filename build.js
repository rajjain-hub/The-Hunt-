const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'public');
const staticFiles = [
  'index.html',
  'style.css',
  'game.js',
  'storage.js',
  'manifest.json',
  'logo.png',
  'favicon.png'
];

fs.mkdirSync(outDir, { recursive: true });

for (const file of staticFiles) {
  const src = path.join(__dirname, file);
  const dest = path.join(outDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
  }
}

console.log(`Built static assets into ${outDir}`);
