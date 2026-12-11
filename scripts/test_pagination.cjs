const fs = require('fs');
const articles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));

const totalArticles = articles.length;
const itemsPerPage = 24;
const totalPages = Math.ceil(totalArticles / itemsPerPage);

console.log('Total articles:', totalArticles);
console.log('Items per page:', itemsPerPage);
console.log('Total pages:', totalPages);

function generatePageNumbers(current, total) {
  if (total <= 1) return ['1'];
  const pages = [];
  pages.push(1);
  const delta = 2;
  let left = Math.max(2, current - delta);
  let right = Math.min(total - 1, current + delta);
  if (left > 2) pages.push('...');
  for (let i = left; i <= right; i++) pages.push(i);
  if (right < total - 1) pages.push('...');
  if (total > 1) pages.push(total);
  return pages;
}

console.log('Page 1 buttons:', generatePageNumbers(1, totalPages));
console.log('Page 2 buttons:', generatePageNumbers(2, totalPages));
console.log('Page 10 buttons:', generatePageNumbers(10, totalPages));
console.log('Page 100 buttons:', generatePageNumbers(100, totalPages));
console.log('Page 266 (last) buttons:', generatePageNumbers(totalPages, totalPages));
