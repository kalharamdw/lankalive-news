import fs from 'fs';

async function checkTicker() {
  const res = await fetch("https://lankalive.lk/", { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  
  // Look for ticker, marquee, breaking, or similar
  const tickerMatches = html.match(/ticker|marquee|breaking|scroll/gi);
  console.log("Ticker keyword matches:", tickerMatches);

  // Search for anything with ticker
  const regex = /<[^>]+(?:class|id)=["'][^"']*(?:ticker|marquee|breaking|scroll)[^"']*["'][^>]*>[\s\S]*?<\/[^>]+>/gi;
  const matches = [...html.matchAll(regex)];
  console.log("Found matches with class/id:", matches.length);
  matches.forEach((m, i) => console.log(`Match ${i}:`, m[0].substring(0, 300)));

  // Also search for bottom fixed elements
  const fixedMatches = [...html.matchAll(/fixed-bottom|bottom-ticker|news-ticker/gi)];
  console.log("Fixed matches:", fixedMatches.map(m => m[0]));
}

checkTicker();
