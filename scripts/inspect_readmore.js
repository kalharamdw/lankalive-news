import fs from 'fs';

async function checkReadmore() {
  const url = 'https://lankalive.lk/si/Readmore?newsID=' + encodeURIComponent('ODg5YjkzZDhjMzdkZjJkN2NhODJhNDMyZWVkZTQzZmUyODM0YWI0YQ==');
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  console.log('Readmore HTML length:', html.length);
  const title = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  console.log('Title:', title ? title[1].trim() : 'NONE');
  
  const ps = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(m => m[1].replace(/<[^>]+>/g, '').trim())
    .filter(p => p.length > 25);
  console.log('Paragraphs count:', ps.length);
  console.log('First paragraph:', ps[0]);

  // Check any breadcrumb or category element
  const breadcrumb = html.match(/<ol[^>]*class=["'][^"']*breadcrumb[^"']*["'][\s\S]*?<\/ol>/i) ||
                     html.match(/<nav[^>]*aria-label=["']breadcrumb["'][\s\S]*?<\/nav>/i);
  if (breadcrumb) {
    console.log('Breadcrumb:', breadcrumb[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
  }

  // Check any category tags
  const catTags = [...html.matchAll(/<a[^>]+href=["'][^"']*Search[^"']*["'][^>]*>([\s\S]*?)<\/a>/gi)];
  console.log('Search links in readmore:', catTags.map(m => m[1].replace(/<[^>]+>/g, '').trim()));
}

checkReadmore();
