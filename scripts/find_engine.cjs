async function findWorkingEngine() {
  const text = 'අත්අඩංගුවට ගත් විමල් අධිකරණයට රැගෙන එයි';
  const q = encodeURIComponent(text);

  const engines = [
    // MyMemory
    { name: 'MyMemory', url: `https://api.mymemory.translated.net/get?q=${q}&langpair=si|en&de=support@lankalive.lk`, parser: (d) => d.responseData?.translatedText },
    // Lingva
    { name: 'Lingva 1', url: `https://lingva.ml/api/v1/si/en/${q}`, parser: (d) => d.translation },
    { name: 'Lingva 2', url: `https://translate.plausibility.cloud/api/v1/si/en/${q}`, parser: (d) => d.translation },
    { name: 'Lingva 3', url: `https://lingva.lunar.icu/api/v1/si/en/${q}`, parser: (d) => d.translation },
    { name: 'Lingva 4', url: `https://lingva.garudalinux.org/api/v1/si/en/${q}`, parser: (d) => d.translation },
    // SimplyTranslate
    { name: 'Simply 1', url: `https://simplytranslate.org/api/translate/?engine=google&from=si&to=en&text=${q}`, parser: (d) => d.translated_text },
    { name: 'Simply 2', url: `https://translate.tiekoetter.com/api/translate/?engine=google&from=si&to=en&text=${q}`, parser: (d) => d.translated_text },
    // LibreTranslate public nodes
    { name: 'Libre 1', url: 'https://libretranslate.com/translate', method: 'POST', body: { q: text, source: 'si', target: 'en' }, parser: (d) => d.translatedText },
    { name: 'Libre 2', url: 'https://translate.fedilab.app/translate', method: 'POST', body: { q: text, source: 'si', target: 'en' }, parser: (d) => d.translatedText },
    { name: 'Libre 3', url: 'https://trans.zapi.lat/translate', method: 'POST', body: { q: text, source: 'si', target: 'en' }, parser: (d) => d.translatedText }
  ];

  for (const eng of engines) {
    try {
      let res;
      if (eng.method === 'POST') {
        res = await fetch(eng.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(eng.body),
          signal: AbortSignal.timeout(4000)
        });
      } else {
        res = await fetch(eng.url, { signal: AbortSignal.timeout(4000) });
      }
      if (res.ok) {
        const data = await res.json();
        const tr = eng.parser(data);
        console.log(`[SUCCESS] ${eng.name}:`, tr);
      } else {
        console.log(`[FAIL ${res.status}] ${eng.name}`);
      }
    } catch(e) {
      console.log(`[ERR] ${eng.name}:`, e.message);
    }
  }
}
findWorkingEngine();
