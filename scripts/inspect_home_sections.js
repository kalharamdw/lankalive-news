import fs from 'fs';

async function inspectHomeSections() {
  const res = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();

  // Find all category headers on the homepage
  const headerRegex = /<(?:h\d|div)[^>]*class=["'][^"']*(?:title|section-title|heading|cat)[^"']*["'][^>]*>([\s\S]*?)<\/(?:h\d|div)>/gi;
  const headers = [];
  let m;
  while ((m = headerRegex.exec(html)) !== null) {
    const text = m[1].replace(/<[^>]+>/g, '').trim();
    if (text.length > 2 && text.length < 50) {
      headers.push(text);
    }
  }
  console.log('Homepage Section Headers:', headers);

  // Let's also look for all readmore links and their nearest preceding section header or container
  const allReadmores = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=([^"']+))["']/gi)];
  console.log(`Total readmore occurrences on homepage: ${allReadmores.length}`);
}

inspectHomeSections();
