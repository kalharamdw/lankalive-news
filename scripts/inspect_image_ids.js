import fs from 'fs';
import path from 'path';

const files = fs.readdirSync('public/assets/images/articles');
console.log("Total files in articles folder:", files.length);

// Extract numeric IDs at start of filename
const ids = new Set();
const fileMap = new Map();

for (const file of files) {
  const match = file.match(/^(\d{5})/);
  if (match) {
    const id = parseInt(match[1], 10);
    ids.add(id);
    if (!fileMap.has(id)) fileMap.set(id, []);
    fileMap.get(id).push(file);
  }
}

const sortedIds = Array.from(ids).sort((a, b) => b - a);
console.log(`Discovered ${sortedIds.length} distinct article IDs in image uploads.`);
console.log("Top 25 most recent IDs:", sortedIds.slice(0, 25));

sortedIds.slice(0, 10).forEach(id => {
  console.log(`ID ${id}:`, fileMap.get(id));
});
