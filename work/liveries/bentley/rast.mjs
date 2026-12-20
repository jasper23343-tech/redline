import sharp from 'sharp'; import fs from 'node:fs';
const d='C:/Users/soups/Documents/redline/work/liveries/bentley/logos/';
let m=fs.readFileSync(d+'Mobil_logo.svg','utf8').replace(/fill="#[0-9A-Fa-f]{6}"/g,'fill="#ffffff"');
await sharp(Buffer.from(m),{density:300}).png().toFile(d+'mobil_white.png');
let p=fs.readFileSync(d+'Pirelli_logo.svg','utf8');
await sharp(Buffer.from(p),{density:600}).png().toFile(d+'pirelli.png');
await sharp(d+'Flag_of_the_United_Kingdom_%283-2%29.svg',{density:200}).png().toFile(d+'uk.png');
