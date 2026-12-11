import fs from 'fs';

async function checkLiveSite() {
  console.log("Fetching https://lankalive.lk/ ...");
  const res = await fetch('https://lankalive.lk/', {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  console.log("Status:", res.status);
  const html = await res.text();
  console.log("HTML length:", html.length);

  // Extract all Readmore links
  const readmoreLinks = [...html.matchAll(/href=["']([^"']*Readmore[^"']*)["']/gi)].map(m => m[1]);
  console.log("Total Readmore link tags on homepage:", readmoreLinks.length);

  const uniqueLinks = [...new Set(readmoreLinks.map(l => {
    if (l.startsWith('/')) return 'https://lankalive.lk' + l;
    if (!l.startsWith('http')) return 'https://lankalive.lk/' + l;
    return l;
  }))];

  console.log("Unique Readmore URLs:", uniqueLinks.length);

  // Extract image tags on homepage
  const imgTags = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(m => m[1]);
  const uploadImgs = imgTags.filter(src => src.includes('/upload/'));
  console.log("Total /upload/ images on homepage:", uploadImgs.length);
  console.log("Unique /upload/ images:", [...new Set(uploadImgs)].length);

  // Print first 10 upload images
  console.log("Sample upload images on homepage:", [...new Set(uploadImgs)].slice(0, 10));

  // Write out all found links
  fs.writeFileSync('scripts/live_homepage_links.json', JSON.stringify({
    uniqueLinks,
    uploadImgs: [...new Set(uploadImgs)]
  }, null, 2));
}

checkLiveSite().catch(console.error);
