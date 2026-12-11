import fs from 'fs';

async function parseCategoryPage() {
  const homeRes = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const cookies = homeRes.headers.get('set-cookie');

  const catUrl = 'https://lankalive.lk/si/Search/get_data?id=Political%20News&&type=MTM=';
  const catRes = await fetch(catUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      'Cookie': cookies || ''
    },
    redirect: 'follow'
  });
  const html = await catRes.text();

  // Find all article cards in this HTML
  // Let's see what the structure is
  console.log("HTML length:", html.length);
  
  // Save a snippet to examine
  fs.writeFileSync('scripts/cat_search_sample.html', html);
  console.log("Saved scripts/cat_search_sample.html");
}

parseCategoryPage().catch(console.error);
