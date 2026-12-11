import fs from 'fs';
import path from 'path';

async function fetchArticleDetails(url) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await res.text();

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : '';

  const dateMatch = html.match(/\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s*(?:Hours)?/i);
  const date = dateMatch ? dateMatch[0].trim() : '2026-11-09 10:00 Hours';

  const allImgMatches = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(m => m[1]);
  const articleImageSrc = allImgMatches.find(src => src.includes('apanel/img/static/news/upload') || src.includes('/upload/'));

  let fullImgUrl = null;
  if (articleImageSrc) {
    if (articleImageSrc.startsWith('http')) fullImgUrl = articleImageSrc;
    else if (articleImageSrc.startsWith('../')) fullImgUrl = 'https://lankalive.lk/' + articleImageSrc.replace(/^\.\.\//, '');
    else if (articleImageSrc.startsWith('/')) fullImgUrl = 'https://lankalive.lk' + articleImageSrc;
    else fullImgUrl = 'https://lankalive.lk/' + articleImageSrc;
  }

  // Extract paragraphs
  let contentBody = '';
  const h1Pos = html.indexOf(h1Match ? h1Match[0] : '<h1');
  const disclaimerPos = html.indexOf('මෙම වෙබ් අඩවියේ පළකරනු ලබන');
  if (h1Pos !== -1 && disclaimerPos !== -1 && disclaimerPos > h1Pos) {
    contentBody = html.substring(h1Pos, disclaimerPos);
  } else {
    contentBody = html;
  }

  const paragraphs = contentBody
    .split(/<br\s*\/?>|<\/p>/i)
    .map(p => p.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
    .filter(p => p.length > 25 && !p.includes('Hours') && !p.includes('About Lanka Live'));

  return { title, date, fullImgUrl, paragraphs };
}

async function run() {
  const url1 = "https://lankalive.lk/si/Readmore?newsID=Zjg5ODdmYjk5NTBiMzk3NzhhMTgzMzM4ZDk5MGJhMDA0ZDc4ZGIzNw%3D%3D";
  const url2 = "https://lankalive.lk/si/Readmore?newsID=YzU2OWIyOGU0ZjVhNzdiNGYzM2I4OTRhMjc1MzAyN2ZiZmEyNDkxZA%3D%3D";

  const d1 = await fetchArticleDetails(url1);
  console.log("Article 1:", d1.title, d1.date, d1.fullImgUrl);
  console.log("Paragraphs 1:", d1.paragraphs);

  const d2 = await fetchArticleDetails(url2);
  console.log("Article 2:", d2.title, d2.date, d2.fullImgUrl);
  console.log("Paragraphs 2:", d2.paragraphs);

  fs.writeFileSync('scripts/new_articles_raw.json', JSON.stringify([ { url: url1, ...d1 }, { url: url2, ...d2 } ], null, 2), 'utf8');
}

run();
