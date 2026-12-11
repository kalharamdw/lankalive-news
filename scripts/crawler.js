import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function fetchHtml(url) {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) {
      console.warn(`Failed to fetch ${url}: status ${res.status}`);
      return null;
    }
    return await res.text();
  } catch (err) {
    console.error(`Error fetching ${url}:`, err.message);
    return null;
  }
}

async function inspectWebsite() {
  console.log("Starting website inspection for https://lankalive.lk/...");
  const homeHtml = await fetchHtml("https://lankalive.lk/");
  if (!homeHtml) {
    console.error("Could not load homepage.");
    return;
  }

  // 1. Identify Logo
  const logoMatches = [...homeHtml.matchAll(/<img[^>]+src=["']([^"']*(?:logo|Logo)[^"']*)["'][^>]*>/gi)];
  console.log("Logo candidates:", logoMatches.map(m => m[1]));

  // All images
  const allImages = [...homeHtml.matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)].map(m => m[1]);
  console.log(`Total images on homepage: ${allImages.length}`);

  // Navigation and Categories
  const navLinks = [];
  const navMatches = [...homeHtml.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
  
  const categoryUrls = new Set();
  const articleUrls = new Set();
  const socialLinks = [];

  for (const match of navMatches) {
    let href = match[1].trim();
    let text = match[2].replace(/<[^>]+>/g, '').trim();

    if (href.startsWith('/')) {
      href = 'https://lankalive.lk' + href;
    } else if (!href.startsWith('http')) {
      href = 'https://lankalive.lk/' + href;
    }

    if (href.includes('Search/get_data')) {
      categoryUrls.add(href);
      navLinks.push({ text, url: href, type: 'category' });
    } else if (href.includes('Readmore?newsID=')) {
      articleUrls.add(href);
    } else if (href.includes('facebook.com') || href.includes('twitter.com') || href.includes('x.com') || href.includes('youtube.com') || href.includes('instagram.com') || href.includes('tiktok.com') || href.includes('whatsapp.com')) {
      socialLinks.push({ text, url: href });
    } else {
      navLinks.push({ text, url: href, type: 'general' });
    }
  }

  console.log(`Discovered ${categoryUrls.size} category pages.`);
  console.log(`Discovered ${articleUrls.size} article links from homepage.`);
  console.log("Category URLs:", Array.from(categoryUrls));

  // Crawl each category page to discover all articles
  for (const catUrl of categoryUrls) {
    console.log(`Fetching category: ${catUrl}...`);
    const catHtml = await fetchHtml(catUrl);
    if (!catHtml) continue;
    const catArticleMatches = [...catHtml.matchAll(/href=["']([^"']*Readmore\?newsID=[^"']*)["']/gi)];
    for (const cam of catArticleMatches) {
      let aHref = cam[1].trim();
      if (aHref.startsWith('/')) aHref = 'https://lankalive.lk' + aHref;
      else if (!aHref.startsWith('http')) aHref = 'https://lankalive.lk/' + aHref;
      articleUrls.add(aHref);
    }
  }

  console.log(`Total unique article URLs discovered: ${articleUrls.size}`);

  // Write temporary crawler result
  const initialData = {
    homeImages: allImages,
    categoryUrls: Array.from(categoryUrls),
    articleUrls: Array.from(articleUrls),
    socialLinks
  };

  fs.writeFileSync(path.join(__dirname, 'crawl_links.json'), JSON.stringify(initialData, null, 2), 'utf8');
  console.log("Initial link crawl complete. Saved to crawl_links.json");
}

inspectWebsite();
