async function probe() {
  try {
    const res = await fetch('https://lankalive.lk/', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    console.log('Status:', res.status);
    const headers = {};
    for (const [k, v] of res.headers.entries()) {
      headers[k] = v;
    }
    console.log('Headers:', headers);
    const html = await res.text();
    console.log('HTML Length:', html.length);

    // Look for feeds or wp-json
    const feed = html.match(/<link[^>]+type=["']application\/rss\+xml["'][^>]*>/i);
    console.log('Feed tag:', feed ? feed[0] : 'None');

    const wp = html.match(/<link[^>]+rel=["']https:\/\/api\.w\.org\/["'][^>]*>/i);
    console.log('WP-JSON tag:', wp ? wp[0] : 'None');

    const gen = html.match(/<meta[^>]+name=["']generator["'][^>]*>/i);
    console.log('Generator:', gen ? gen[0] : 'None');

    // Check common feed endpoints
    for (const path of ['/feed', '/feed/', '/rss', '/rss.xml', '/wp-json/wp/v2/posts?per_page=10', '/api/posts', '/sitemap.xml']) {
      try {
        const r = await fetch('https://lankalive.lk' + path, { method: 'HEAD', headers: { 'User-Agent': 'Mozilla/5.0' } });
        console.log(`Endpoint ${path}: Status ${r.status}, Content-Type: ${r.headers.get('content-type')}`);
      } catch (err) {
        console.log(`Endpoint ${path}: Error ${err.message}`);
      }
    }
  } catch (e) {
    console.error('Probe failed:', e);
  }
}

probe();
