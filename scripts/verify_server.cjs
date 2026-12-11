async function test() {
  const res = await fetch('http://localhost:3000/');
  const html = await res.text();
  console.log('Server status:', res.status);
  const scriptMatch = html.match(/src="([^"]+\.js)"/);
  const cssMatch = html.match(/href="([^"]+\.css)"/);
  console.log('Script tag:', scriptMatch ? scriptMatch[1] : 'none');
  console.log('CSS tag:', cssMatch ? cssMatch[1] : 'none');

  if (scriptMatch) {
    const jsRes = await fetch('http://localhost:3000' + scriptMatch[1]);
    const jsText = await jsRes.text();
    console.log('JS fetched size:', jsText.length);
    console.log('JS contains reader-font-btn:', jsText.includes('reader-font-btn'));
    console.log('JS contains reader-font-dec:', jsText.includes('reader-font-dec'));
    console.log('JS contains reader-font-inc:', jsText.includes('reader-font-inc'));
  }

  if (cssMatch) {
    const cssRes = await fetch('http://localhost:3000' + cssMatch[1]);
    const cssText = await cssRes.text();
    console.log('CSS fetched size:', cssText.length);
    console.log('CSS contains font eradication rule:', cssText.includes('display:none!important') || cssText.includes('display: none !important'));
    console.log('CSS has fixed 1.2rem font size:', cssText.includes('1.2rem'));
  }
}
test();
