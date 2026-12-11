import fs from 'fs';

const ourArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
console.log('Sample article 0:');
console.log('id:', ourArticles[0].id);
console.log('originalId:', ourArticles[0].originalId);
console.log('title:', ourArticles[0].title);
console.log('date:', ourArticles[0].date);
console.log('category:', ourArticles[0].category);
console.log('imageUrl:', ourArticles[0].imageUrl);
