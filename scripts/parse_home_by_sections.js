import fs from 'fs';

async function parseSections() {
  const res = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();

  // Look for occurrences of section names in the HTML
  const sectionKeywords = [
    { cat: 'Political News', kw: 'දේශපාලන' },
    { cat: 'Foreign News', kw: 'විදෙස්' },
    { cat: 'Sports Live', kw: 'ක්‍රීඩා' },
    { cat: 'Business Live', kw: 'ව්‍යාපාරික' },
    { cat: 'Gossip Live', kw: 'ගොසිප්' },
    { cat: 'Entertainment', kw: 'විනෝදාස්වාද' },
    { cat: 'News Highlights', kw: 'විශේෂාංග' }
  ];

  for (const sk of sectionKeywords) {
    const idx = html.indexOf(sk.kw);
    console.log(`\n--- Keyword "${sk.kw}" (${sk.cat}) ---`);
    if (idx !== -1) {
      console.log('Surrounding HTML (500 chars):');
      console.log(html.substring(Math.max(0, idx - 100), Math.min(html.length, idx + 400)));
    } else {
      console.log('Not found in homepage HTML');
    }
  }
}

parseSections();
