import fs from 'fs';

async function checkDetails() {
  const url = 'https://lankalive.lk/si/Readmore?newsID=' + encodeURIComponent('MDg0YzRiNGQ2NTBlZjNhZjczMGZjYzdkZmQ4ZmIzODM2ODAyMDdjMQ==');
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const html = await res.text();
  fs.writeFileSync('scripts/sample_readmore.html', html, 'utf8');
  
  // Find all breadcrumbs, badges, or categories
  const lines = html.split('\n');
  lines.forEach((l, i) => {
    if (l.includes('breadcrumb') || l.includes('category') || l.includes('badge') || l.includes('typeID') || l.includes('Posted') || l.includes('date')) {
      console.log(`${i+1}: ${l.trim()}`);
    }
  });
}

checkDetails();
