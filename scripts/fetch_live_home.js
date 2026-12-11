import fs from 'fs';

async function fetchLatest() {
  try {
    const res = await fetch('https://lankalive.lk', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });
    console.log('Status:', res.status);
    const html = await res.text();
    console.log('HTML length:', html.length);
    fs.writeFileSync('scripts/live_home.html', html, 'utf8');
    
    // Find links with Readmore
    const matches = [...html.matchAll(/href=["']([^"']*Readmore[^"']*)["']/gi)];
    console.log('Found Readmore links count:', matches.length);
    const unique = [...new Set(matches.map(m => m[1]))];
    console.log('Unique Readmore links count:', unique.length);
    console.log('First 15 links:', unique.slice(0, 15));
  } catch(e) {
    console.error('Error:', e.message);
  }
}

fetchLatest();
