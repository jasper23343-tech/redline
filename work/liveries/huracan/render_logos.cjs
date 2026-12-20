// Renders logos/*.svg to art/*.png with sharp. Run from the repo root: node work/liveries/huracan/render_logos.mjs
const sharp = require('sharp');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'logos'), out = path.join(__dirname, 'art');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.svg')))
  sharp(path.join(dir, f), { density: 600 }).resize(1600, 1600, { fit: 'inside' }).png().toFile(path.join(out, f.replace('.svg', '.png')));
