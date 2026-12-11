import fs from 'fs';

async function fetchOne() {
  const newsId = 'MDg0YzRiNGQ2NTBlZjNhZjczMGZjYzdkZmQ4ZmIzODM2ODAyMDdjMQ==';
  const url = 'https://lankalive.lk/si/Readmore?newsID=' + encodeURIComponent(newsId);
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  console.log('Status:', res.status, 'HTML length:', html.length);
  
  // Title
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  console.log('Title:', h1Match ? h1Match[1].trim() : 'no title');

  // Date
  const dateMatch = html.match(/<time[^>]*>([\s\S]*?)<\/time>/i) ||
                    html.match(/<span[^>]*class=["'][^"']*date[^"']*["'][^>]*>([\s\S]*?)<\/span>/i) ||
                    html.match(/(\d{4}-\d{2}-\d{2}[^<]*)/i);
  console.log('Date:', dateMatch ? dateMatch[1].trim() : 'no date');

  // Category
  const catMatch = html.match(/<a[^>]*class=["'][^"']*category[^"']*["'][^>]*>([\s\S]*?)<\/a>/i) ||
                   html.match(/class=["'][^"']*badge[^"']*["']>([\s\S]*?)<\//i);
  console.log('Category:', catMatch ? catMatch[1].trim() : 'no cat');

  // Image
  const imgMatch = html.match(/<div class=["']news_read_more_img["']>[\s\S]*?<img[^>]+src=["']([^"']+)["']/i) ||
                   html.match(/<img[^>]+src=["']([^"']*(?:uploads|articles|news)[^"']*)["']/i);
  console.log('Image:', imgMatch ? imgMatch[1] : 'no image');

  // Content
  const pMatch = html.match(/<p class=["']align-justify news_read_more["']>([\s\S]*?)<\/p>/i);
  if (pMatch) {
    console.log('Content snippet:', pMatch[1].slice(0, 300));
  }
}

fetchOne();
