import fs from 'fs';

async function checkLiveUpdates() {
  console.log("Checking live site https://lankalive.lk/ for articles and details...");
  const res = await fetch("https://lankalive.lk/", {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  const html = await res.text();

  // Extract all article links and their headlines on the page
  const regex = /<a[^>]+href=["']([^"']*Readmore\?newsID=[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const matches = [...html.matchAll(regex)];
  
  const liveStories = [];
  const seenUrls = new Set();

  for (const m of matches) {
    let url = m[1].trim();
    if (url.startsWith('/')) url = 'https://lankalive.lk' + url;
    else if (!url.startsWith('http')) url = 'https://lankalive.lk/' + url;

    const title = m[2].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/^-\s*/, '').trim();
    if (title.length > 5 && !seenUrls.has(url)) {
      seenUrls.add(url);
      liveStories.push({ url, title });
    }
  }

  console.log(`Found ${liveStories.length} unique article entries on the live homepage:`);
  liveStories.forEach((s, i) => console.log(`[${i+1}] ${s.title} (${s.url})`));

  // Compare with current local dataset
  const currentArticles = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  const currentUrls = new Set(currentArticles.map(a => a.originalUrl));
  const currentTitles = new Set(currentArticles.map(a => a.title.si.trim()));

  const newArticles = liveStories.filter(s => !currentUrls.has(s.url) && !currentTitles.has(s.title));
  console.log(`\nNew articles on live site not yet in local dataset: ${newArticles.length}`);
  newArticles.forEach((s, i) => console.log(`NEW [${i+1}] ${s.title} (${s.url})`));

  fs.writeFileSync('scripts/live_check_result.json', JSON.stringify({ liveStories, newArticles }, null, 2), 'utf8');
}

checkLiveUpdates();
