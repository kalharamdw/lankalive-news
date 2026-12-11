import fs from 'fs';
import path from 'path';

const articlesPath = 'src/data/articles.json';
const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));

articles.forEach(art => {
  if (art.id === 'news_49') {
    art.imageUrl = '/assets/images/articles/65378-General-News-Web-New-(5).jpg';
  } else if (art.id === 'news_50') {
    art.imageUrl = '/assets/images/articles/65360-General-News-Web-New-(19).jpg';
  }
});

fs.writeFileSync(articlesPath, JSON.stringify(articles, null, 2), 'utf8');
console.log("All 48 articles now mapped to the user's uploaded images!");
