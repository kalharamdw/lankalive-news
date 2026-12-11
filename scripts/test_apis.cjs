async function testAPIs() {
  const text = 'විදුලි බිඳවැටීම පිළිබඳ වාර්තාව නිකුත් කෙරේ';
  
  // Test Lingva instances
  const lingvaInstances = [
    'https://lingva.ml/api/v1/si/en/' + encodeURIComponent(text),
    'https://translate.plausibility.cloud/api/v1/si/en/' + encodeURIComponent(text),
    'https://lingva.lunar.icu/api/v1/si/en/' + encodeURIComponent(text)
  ];
  
  for (const url of lingvaInstances) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (res.ok) {
        const d = await res.json();
        console.log('Lingva (' + url + '):', d.translation);
        return;
      }
    } catch (e) {
      // ignore
    }
  }
  console.log('No lingva reached');
}
testAPIs();
