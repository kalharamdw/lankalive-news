async function testProxies() {
  const q = encodeURIComponent('බස් රථයක ගැටීමෙන් මෙහෙණින් වහන්සේ නමක් අපවත් වෙයි');
  const targetUrl = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=si&tl=en&dt=t&q=' + q;

  const proxies = [
    'https://api.allorigins.win/raw?url=' + encodeURIComponent(targetUrl),
    'https://corsproxy.io/?' + encodeURIComponent(targetUrl),
    'https://thingproxy.freeboard.io/fetch/' + targetUrl
  ];

  for (const p of proxies) {
    try {
      console.log('Testing proxy:', p.slice(0, 40));
      const res = await fetch(p, { signal: AbortSignal.timeout(5000) });
      console.log('Status:', res.status);
      if (res.ok) {
        const d = await res.json();
        console.log('SUCCESS! Translated:', d[0][0][0]);
        return;
      }
    } catch(e) {
      console.log('Proxy error:', e.message);
    }
  }
}
testProxies();
