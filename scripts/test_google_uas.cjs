async function testGoogleHeaders() {
  const q = encodeURIComponent('අත්අඩංගුවට ගත් විමල් අධිකරණයට රැගෙන එයි');
  const uas = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'GoogleTranslate/6.28.0.04.428238711 (Linux; U; Android 13; Pixel 7)',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  ];

  for (const ua of uas) {
    try {
      const res = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=si&tl=en&dt=t&q=' + q, {
        headers: {
          'User-Agent': ua,
          'Accept': '*/*',
          'Accept-Language': 'en-US,en;q=0.9'
        }
      });
      console.log('Status with UA:', res.status);
      if (res.ok) {
        const d = await res.json();
        console.log('Success:', d[0][0][0]);
        return;
      }
    } catch(e) {
      console.log('Err:', e.message);
    }
  }
}
testGoogleHeaders();
