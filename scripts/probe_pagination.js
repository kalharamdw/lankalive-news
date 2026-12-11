import fs from 'fs';

async function testPagination() {
  const url = 'https://lankalive.lk/si/Search/get_data?id=News Highlights&&type=Mg==';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  
  // Look for pagination links
  const links = [...html.matchAll(/href=["']([^"']*)["']/gi)].map(m => m[1]);
  const pageLinks = links.filter(l => l.includes('page') || l.includes('Search') || l.includes('offset') || l.includes('p=') || l.includes('/'));
  console.log('Sample links from category page:');
  console.log(pageLinks.slice(0, 30));

  // Check if pagination container exists
  const pag = html.match(/<ul[^>]*class=["'][^"']*pagination[^"']*["'][\s\S]*?<\/ul>/i) ||
              html.match(/<div[^>]*class=["'][^"']*page[^"']*["'][\s\S]*?<\/div>/i);
  if (pag) {
    console.log('Pagination HTML found:', pag[0].substring(0, 500));
  } else {
    console.log('No standard pagination class found. Checking any <a> tags with numbers:');
    const numLinks = [...html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>(\d+)<\/a>/gi)];
    console.log('Number links:', numLinks.map(m => ({ num: m[2], href: m[1] })));
  }
}

testPagination();
