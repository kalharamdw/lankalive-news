import fs from 'fs';

const html = fs.readFileSync('scripts/cat_search_sample.html', 'utf8');

// Let's find some article blocks
const readMoreMatches = [...html.matchAll(/<a[^>]+href=["']([^"']*Readmore\?newsID=[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)];
console.log("Total Readmore anchor tags:", readMoreMatches.length);

// Let's extract the first 10 items
const items = [];
const itemRegex = /<div[^>]*class=["'][^"']*col-[^"']*["'][^>]*>([\s\S]*?Readmore\?newsID=[\s\S]*?)<\/div>/gi;

// Let's search for image tags and headings
const imgMatches = [...html.matchAll(/<img[^>]+src=["']([^"']*upload[^"']*)["'][^>]*>/gi)].map(m => m[1]);
console.log("Total upload images on category page:", imgMatches.length);
console.log("Unique upload images on category page:", [...new Set(imgMatches)].length);

// Sample of 10 images
console.log("Sample upload images:", [...new Set(imgMatches)].slice(0, 10));

// Let's check how an individual article item looks
const firstBlock = html.substring(html.indexOf('Readmore?newsID='), html.indexOf('Readmore?newsID=') + 1000);
console.log("\nSample around first Readmore link:\n", firstBlock);
