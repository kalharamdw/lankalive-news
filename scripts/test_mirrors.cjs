async function testEndpoints() {
  const text = 'විදුලි ගාස්තු අඩු කිරීම ලබන මස සිට';
  
  // 1. Test MyMemory
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=si|en&de=editor@lankalive.lk`);
    const d = await res.json();
    console.log('MyMemory:', d.responseData?.translatedText);
  } catch(e) { console.log('MyMemory err:', e.message); }

  // 2. Test Lingva instances
  const lingvaHosts = [
    'https://lingva.ml',
    'https://translate.plausibility.cloud',
    'https://lingva.lunar.icu',
    'https://lingva.garudalinux.org',
    'https://lingva.onrender.com'
  ];
  for (const h of lingvaHosts) {
    try {
      const res = await fetch(`${h}/api/v1/si/en/${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const d = await res.json();
        console.log(`Lingva (${h}):`, d.translation);
        break;
      }
    } catch(e) {}
  }

  // 3. Test simplytranslate instances
  const simplyHosts = [
    'https://simplytranslate.org',
    'https://translate.tiekoetter.com',
    'https://st.alefvanoon.xyz'
  ];
  for (const h of simplyHosts) {
    try {
      const res = await fetch(`${h}/api/translate/?engine=google&from=si&to=en&text=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const d = await res.json();
        console.log(`SimplyTranslate (${h}):`, d.translated_text);
        break;
      }
    } catch(e) {}
  }
}
testEndpoints();
