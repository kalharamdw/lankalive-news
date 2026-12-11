import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const articles = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), 'utf8'));

let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://lankalive.lk/</loc>
    <xhtml:link rel="alternate" hreflang="si" href="https://lankalive.lk/?lang=si"/>
    <xhtml:link rel="alternate" hreflang="en" href="https://lankalive.lk/?lang=en"/>
    <xhtml:link rel="alternate" hreflang="ta" href="https://lankalive.lk/?lang=ta"/>
    <changefreq>always</changefreq>
    <priority>1.0</priority>
  </url>
`;

// Categories
const categories = ["News Highlights", "Political News", "Foreign News", "Sports Live", "Business Live", "Gossip Live", "Entertainment"];
categories.forEach(cat => {
  const encCat = encodeURIComponent(cat);
  xml += `  <url>
    <loc>https://lankalive.lk/?cat=${encCat}</loc>
    <changefreq>hourly</changefreq>
    <priority>0.8</priority>
  </url>
`;
});

// Articles
articles.forEach(art => {
  xml += `  <url>
    <loc>https://lankalive.lk/?id=${art.id}</loc>
    <xhtml:link rel="alternate" hreflang="si" href="https://lankalive.lk/?id=${art.id}&amp;lang=si"/>
    <xhtml:link rel="alternate" hreflang="en" href="https://lankalive.lk/?id=${art.id}&amp;lang=en"/>
    <xhtml:link rel="alternate" hreflang="ta" href="https://lankalive.lk/?id=${art.id}&amp;lang=ta"/>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>
`;
});

xml += `</urlset>\n`;

fs.writeFileSync(path.join(rootDir, 'public', 'sitemap.xml'), xml, 'utf8');
console.log(`Generated sitemap.xml with ${articles.length} articles and categories.`);
