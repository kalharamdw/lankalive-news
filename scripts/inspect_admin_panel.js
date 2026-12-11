import fs from 'fs';

const admin = fs.readFileSync('src/js/adminPanel.js', 'utf8');
const lines = admin.split('\n');

console.log('Total lines in adminPanel.js:', lines.length);
console.log('First 60 lines:');
console.log(lines.slice(0, 60).join('\n'));
