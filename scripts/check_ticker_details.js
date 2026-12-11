import fs from 'fs';

async function checkTickerDetails() {
  const res = await fetch("https://lankalive.lk/", { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  
  const m = html.indexOf('ticker_n');
  if (m !== -1) {
    console.log("Ticker container context:");
    console.log(html.substring(Math.max(0, m - 500), Math.min(html.length, m + 1500)));
  }
}

checkTickerDetails();
