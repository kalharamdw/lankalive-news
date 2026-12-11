import fs from 'fs';

async function fetchLatest() {
  const res = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  fs.writeFileSync('scripts/live_home_latest.html', html);

  // Extract all hrefs with /news/ or similar
  const regex = /<a[^>]+href=["']([^"']*(?:news|view|article|read)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const articles = [];
  let match;
  while ((match = regex.exec(html)) !== null) {
    const href = match[1];
    const rawText = match[2].replace(/<[^>]+>/g, '').trim();
    if (rawText.length > 12 && !rawText.includes('කියවන්න')) {
      articles.push({ href, title: rawText });
    }
  }

  // Deduplicate
  const unique = [];
  const seen = new Set();
  for (const a of articles) {
    if (!seen.has(a.href) && !seen.has(a.title)) {
      seen.add(a.href);
      seen.add(a.title);
      unique.push(a);
    }
  }

  console.log(`Found ${unique.length} unique news items on https://lankalive.lk right now:`);
  unique.slice(0, 20).forEach((a, i) => {
    console.log(`[${i+1}] ${a.href} => ${a.title}`);
  });
}

fetchLatest();
