import fs from 'fs';

const html = fs.readFileSync('scripts/live_home.html', 'utf8');

// Find all unique links on the page
const allLinks = [...html.matchAll(/href=["']([^"']+)["']/gi)].map(m => m[1]);
const internal = [...new Set(allLinks.filter(l => l.includes('lankalive.lk') || l.startsWith('/')))];
console.log('Internal links on homepage:', internal);
