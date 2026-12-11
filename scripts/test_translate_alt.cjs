async function test() {
  const url = 'https://translate.google.com/m?sl=si&tl=en&q=' + encodeURIComponent('ශ්‍රී ලංකා');
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X)'
    }
  });
  console.log('m.google status:', res.status);
  const html = await res.text();
  const match = html.match(/class="result-container">([^<]+)</);
  console.log('Result:', match ? match[1] : 'no match');
}
test();
