import fs from 'fs';

const html = fs.readFileSync('scripts/sample_readmore.html', 'utf8');
const h1Index = html.indexOf('<h1');
if (h1Index !== -1) {
  console.log('--- 500 chars before H1 ---');
  console.log(html.slice(Math.max(0, h1Index - 500), h1Index));
  console.log('--- 800 chars after H1 ---');
  console.log(html.slice(h1Index, h1Index + 800));
}
