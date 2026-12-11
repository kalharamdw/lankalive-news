import fs from 'fs';

async function scanAllTypes() {
  const homeRes = await fetch('https://lankalive.lk/', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
  });
  const cookies = homeRes.headers.get('set-cookie');

  for (let i = 1; i <= 20; i++) {
    const b64 = Buffer.from(String(i)).toString('base64');
    const url = `https://lankalive.lk/si/Search/get_data?id=Category${i}&&type=${encodeURIComponent(b64)}`;
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          'Cookie': cookies || ''
        },
        redirect: 'follow'
      });
      const html = await res.text();
      const count = (html.match(/data\.push\(/g) || []).length;
      if (count > 0) {
        console.log(`Type ${i} (${b64}): Found ${count} articles!`);
      }
    } catch (e) {}
  }
}

scanAllTypes().catch(console.error);
