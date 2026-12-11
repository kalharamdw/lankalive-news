async function testTLDs() {
  const tlds = ['com', 'lk', 'co.in', 'co.uk', 'com.sg', 'com.my', 'ca', 'com.au'];
  for (const tld of tlds) {
    try {
      const url = `https://translate.google.${tld}/translate_a/single?client=gtx&sl=si&tl=en&dt=t&q=` + encodeURIComponent('ශ්‍රී ලංකා');
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
      console.log(`translate.google.${tld}:`, res.status);
      if (res.ok) {
        const d = await res.json();
        console.log(`Success on .${tld}!`, d[0][0][0]);
      }
    } catch(e) {
      console.log(`translate.google.${tld} error:`, e.message);
    }
  }
}
testTLDs();
