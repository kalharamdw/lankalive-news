import fs from 'fs';

async function checkNavbar() {
  const res = await fetch('https://lankalive.lk/', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  });
  const html = await res.text();

  // Find all category / nav links in the live homepage HTML
  const navMatches = [...html.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  
  const relevantLinks = navMatches
    .map(m => ({ href: m[1], text: m[2].replace(/<[^>]+>/g, '').trim() }))
    .filter(item => item.href.includes('Search') || item.href.includes('category') || item.href.includes('type='));

  console.log('Relevant category / search links found:', relevantLinks.length);
  console.log(JSON.stringify(relevantLinks, null, 2));
}

checkNavbar().catch(console.error);
