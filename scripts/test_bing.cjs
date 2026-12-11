async function testBing() {
  try {
    const res = await fetch('https://www.bing.com/translator');
    const html = await res.text();
    const igMatch = html.match(/IG:"([^"]+)"/);
    const iidMatch = html.match(/data-iid="([^"]+)"/);
    console.log('Bing IG:', igMatch ? igMatch[1] : 'none');
    console.log('Bing IID:', iidMatch ? iidMatch[1] : 'none');

    if (igMatch) {
      const transRes = await fetch(`https://www.bing.com/ttranslatev3?isVertical=1&IG=${igMatch[1]}&IID=${iidMatch ? iidMatch[1] : 'translator.5028'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'fromLang=si&text=' + encodeURIComponent('ශ්‍රී ලංකා') + '&to=en'
      });
      console.log('Bing trans status:', transRes.status);
      const data = await transRes.json();
      console.log('Bing result:', data);
    }
  } catch(e) {
    console.log('Bing err:', e.message);
  }
}
testBing();
