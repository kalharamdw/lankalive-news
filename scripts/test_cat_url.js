async function testCategoryUrl() {
  const url = 'https://lankalive.lk/si/Search/get_data?id=Political%20News&&type=MTM=';
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  console.log('Status:', res.status);
  const html = await res.text();
  console.log('Length:', html.length);
  const newsLinks = [...html.matchAll(/href=["']([^"']*Readmore\?newsID=[^"']*)["']/gi)].map(m => m[1]);
  console.log('News links in Political News:', newsLinks.length);
  newsLinks.slice(0, 5).forEach(l => console.log(l));
}

testCategoryUrl();
