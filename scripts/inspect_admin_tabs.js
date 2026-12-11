import fs from 'fs';

const admin = fs.readFileSync('src/js/adminPanel.js', 'utf8');
const lines = admin.split('\n');

lines.forEach((l, i) => {
  if (l.includes('data-tab') || l.includes('renderArticlesTab') || l.includes('sync') || l.includes('Firebase') || l.includes('refresh') || l.includes('fetch')) {
    if (l.trim().startsWith('<') || l.trim().startsWith('this.') || l.trim().startsWith('async') || l.trim().startsWith('render') || l.trim().includes('btn')) {
      console.log(`${i+1}: ${l.trim()}`);
    }
  }
});
