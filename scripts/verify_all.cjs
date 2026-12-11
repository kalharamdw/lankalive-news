const fs = require('fs');

async function verify() {
  console.log('Testing localhost:3000...');
  const res = await fetch('http://localhost:3000/');
  console.log('HTTP Status:', res.status);
  const html = await res.text();
  console.log('HTML size:', html.length);
  console.log('Contains sticky container:', html.includes('sticky-header-container'));
  console.log('Contains reader view container:', html.includes('article-reader-view'));

  // Test articles dataset
  const arts = JSON.parse(fs.readFileSync('src/data/articles.json', 'utf8'));
  console.log('Total articles:', arts.length);

  const testIds = ['news_1', 'news_50', 'news_100', 'news_500', 'news_1000', 'news_2500', 'news_5000'];
  const siRegex = /[\u0D80-\u0DFF]/;

  for (const id of testIds) {
    const art = arts.find(a => a.id === id);
    if (!art) {
      console.error('Missing art:', id);
      continue;
    }
    const hasSiInEn = siRegex.test(art.title.en);
    const hasSiInTa = siRegex.test(art.title.ta);
    console.log(`[${id}] SI: "${art.title.si.slice(0, 45)}..."`);
    console.log(`[${id}] EN: "${art.title.en.slice(0, 45)}..." (Sinhala clean: ${!hasSiInEn})`);
    console.log(`[${id}] TA: "${art.title.ta.slice(0, 45)}..." (Sinhala clean: ${!hasSiInTa})`);
  }

  // Count total articles with any Sinhala in EN/TA
  const totalEnSi = arts.filter(a => siRegex.test(a.title.en)).length;
  const totalTaSi = arts.filter(a => siRegex.test(a.title.ta)).length;
  console.log('TOTAL articles with Sinhala in EN title:', totalEnSi);
  console.log('TOTAL articles with Sinhala in TA title:', totalTaSi);

  // Check CSS for font controls removal and spotlight border
  const css = fs.readFileSync('src/css/style.css', 'utf8');
  console.log('CSS has readerSpotlightPulse:', css.includes('readerSpotlightPulse'));
  console.log('CSS has reader-spotlight-ribbon:', css.includes('reader-spotlight-ribbon'));
  console.log('CSS has reader-font-controls:', css.includes('reader-font-controls'));
  console.log('CSS reader-paragraphs font size fixed:', css.includes('font-size: 1.15rem;'));
}

verify();
