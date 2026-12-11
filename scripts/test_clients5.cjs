async function testClients5() {
  const url = 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=si&tl=en&q=' + encodeURIComponent('ශ්‍රී ලංකා');
  const res = await fetch(url);
  console.log('clients5 status:', res.status);
  const text = await res.text();
  console.log('clients5 text:', text);
}
testClients5();
