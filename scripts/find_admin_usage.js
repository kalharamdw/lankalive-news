import fs from 'fs';

const main = fs.readFileSync('src/js/main.js', 'utf8');
const lines = main.split('\n');

lines.forEach((l, i) => {
  if (l.includes('adminPanel') || l.includes('AdminPanel')) {
    console.log(`${i+1}: ${l}`);
  }
});
