async function testReadmore() {
  const url = 'https://lankalive.lk/si/Readmore?newsID=YmJmYzlkMTRkN2ZjY2Y0ZjliMjZiMzQ5ZTE4MTkyZmM3ZDA3ZDM5Mg==';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  console.log('Status:', res.status);
  const html = await res.text();
  console.log('HTML length:', html.length);

  // Extract title, category, date, image, and paragraphs
  const titleMatch = html.match(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/i);
  console.log('Title Match:', titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : 'None');

  const imgMatch = html.match(/<img[^>]+src=["']([^"']*(?:uploads|news|images)[^"']*)["'][^>]*>/i);
  console.log('Image Match:', imgMatch ? imgMatch[1] : 'None');

  // Paragraphs
  const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
    .map(m => m[1].replace(/<[^>]+>/g, '').trim())
    .filter(p => p.length > 25);
  console.log('Found paragraphs:', paragraphs.length);
  paragraphs.slice(0, 3).forEach((p, i) => console.log(`P${i+1}:`, p));
}

testReadmore();
