async function testDuckDuckGo() {
  try {
    const vqdRes = await fetch('https://duckduckgo.com/?q=duckduckgo+translate');
    // or test other free translation endpoints
  } catch(e) {}
}

async function testLibre() {
  const instances = [
    'https://translate.argosopentech.com/translate',
    'https://libretranslate.de/translate',
    'https://translate.terraprint.co/translate'
  ];
  for (const inst of instances) {
    try {
      const res = await fetch(inst, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: 'ශ්‍රී ලංකා', source: 'si', target: 'en' }),
        signal: AbortSignal.timeout(4000)
      });
      console.log(inst, res.status);
      if (res.ok) {
        const d = await res.json();
        console.log('Result:', d);
      }
    } catch(e) {
      console.log(inst, e.message);
    }
  }
}
testLibre();
