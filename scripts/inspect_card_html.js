import fs from 'fs';

async function inspectCards() {
  const url = 'https://lankalive.lk/si/Search/get_data?id=Political%20News&&type=MTM=';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const html = await res.text();
  fs.writeFileSync('scripts/cat_sample.html', html);

  // Match blocks around Readmore?newsID=
  const blocks = html.split(/<div[^>]*class=["'][^"']*item[^"']*["']/i);
  console.log('Item blocks:', blocks.length);
  if (blocks.length > 1) {
    console.log('Sample Block 1:\n', blocks[1].substring(0, 800));
  }
}

inspectCards();
