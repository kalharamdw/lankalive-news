import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const ASSETS_DIR = path.join(rootDir, 'public', 'assets');
const IMAGES_DIR = path.join(ASSETS_DIR, 'images', 'articles');
const LOGOS_DIR = path.join(ASSETS_DIR, 'logos');
const ADS_DIR = path.join(ASSETS_DIR, 'ads');

[ASSETS_DIR, IMAGES_DIR, LOGOS_DIR, ADS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

async function downloadFile(url, destPath) {
  try {
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 100) {
      return true;
    }
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36'
      }
    });
    if (!res.ok) {
      console.warn(`Failed downloading ${url}: ${res.status}`);
      return false;
    }
    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(destPath, buffer);
    return true;
  } catch (err) {
    console.error(`Download error for ${url}:`, err.message);
    return false;
  }
}

async function scrapeFullSite() {
  console.log("=== STEP 1: DOWNLOADING LOGOS & BRAND ASSETS ===");
  const logoUrl = "https://lankalive.lk/web/img/logo.png";
  const logoDest = path.join(LOGOS_DIR, 'logo.png');
  await downloadFile(logoUrl, logoDest);
  console.log("Downloaded logo to", logoDest);

  // Download known ads/banners
  const adUrls = [
    { url: "https://lankalive.lk/web/img/adv/Marikkar100300.jpg", name: "Marikkar100300.jpg" },
    { url: "https://lankalive.lk/web/img/adv/Sanjeewa100300.jpg", name: "Sanjeewa100300.jpg" },
    { url: "https://lankalive.lk/web/img/adv/cha.jpeg", name: "cha.jpeg" },
    { url: "https://lankalive.lk/web/img/what.jpeg", name: "what.jpeg" }
  ];
  for (const ad of adUrls) {
    await downloadFile(ad.url, path.join(ADS_DIR, ad.name));
  }

  // Load crawled links
  const crawlLinks = JSON.parse(fs.readFileSync(path.join(__dirname, 'crawl_links.json'), 'utf8'));
  const articleUrls = crawlLinks.articleUrls;

  console.log(`=== STEP 2: SCRAPING ${articleUrls.length} ARTICLES ===`);

  const articles = [];
  let index = 0;

  for (const aUrl of articleUrls) {
    index++;
    console.log(`[${index}/${articleUrls.length}] Scraping: ${aUrl}`);
    try {
      const res = await fetch(aUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      });
      if (!res.ok) continue;
      const html = await res.text();

      // Extract newsID from URL
      const newsIdMatch = aUrl.match(/newsID=([^&]+)/);
      const rawId = newsIdMatch ? decodeURIComponent(newsIdMatch[1]) : `art_${index}`;
      const safeId = `news_${index}`;

      // Title
      const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
      const title = h1Match ? h1Match[1].replace(/<[^>]+>/g, '').trim() : '';

      // Date
      const dateMatch = html.match(/\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}\s*(?:Hours)?/i);
      const date = dateMatch ? dateMatch[0].trim() : '2026-11-09 10:00 Hours';

      // Images in article
      const allImgMatches = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)].map(m => m[1]);
      // The article main image usually contains 'apanel/img/static/news/upload' or is an article image
      const articleImageSrc = allImgMatches.find(src => src.includes('apanel/img/static/news/upload') || src.includes('/upload/')) || 
                             allImgMatches.find(src => !src.includes('logo') && !src.includes('adv/') && !src.includes('what.jpeg'));

      let fullImgUrl = null;
      let localImgPath = '/assets/images/placeholder.jpg';

      if (articleImageSrc) {
        if (articleImageSrc.startsWith('http')) {
          fullImgUrl = articleImageSrc;
        } else if (articleImageSrc.startsWith('../')) {
          fullImgUrl = 'https://lankalive.lk/' + articleImageSrc.replace(/^\.\.\//, '');
        } else if (articleImageSrc.startsWith('/')) {
          fullImgUrl = 'https://lankalive.lk' + articleImageSrc;
        } else {
          fullImgUrl = 'https://lankalive.lk/' + articleImageSrc;
        }

        const ext = path.extname(fullImgUrl.split('?')[0]) || '.jpg';
        const imgFileName = `article_${index}${ext}`;
        const imgDest = path.join(IMAGES_DIR, imgFileName);
        const downloaded = await downloadFile(fullImgUrl, imgDest);
        if (downloaded) {
          localImgPath = `/assets/images/articles/${imgFileName}`;
        }
      }

      // Paragraphs & full content
      // Locate the article body. It is after <h1...> and before the editorial disclaimer: "මෙම වෙබ් අඩවියේ පළකරනු ලබන පුවතක් හේතුවෙන්"
      let contentBody = '';
      const h1Pos = html.indexOf(h1Match ? h1Match[0] : '<h1');
      const disclaimerPos = html.indexOf('මෙම වෙබ් අඩවියේ පළකරනු ලබන');
      
      if (h1Pos !== -1 && disclaimerPos !== -1 && disclaimerPos > h1Pos) {
        contentBody = html.substring(h1Pos, disclaimerPos);
      } else {
        contentBody = html;
      }

      // Extract text paragraphs from contentBody
      const paragraphs = contentBody
        .split(/<br\s*\/?>|<\/p>/i)
        .map(p => p.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim())
        .filter(p => p.length > 25 && !p.includes('Hours') && !p.includes('About Lanka Live'));

      // Determine category from known list or default
      let category = 'News Highlights';
      // Search for category indicators in html or URL
      if (html.includes('Political') || html.includes('දේශපාලන')) category = 'Political News';
      else if (html.includes('Sports') || html.includes('ක්‍රීඩා') || html.includes('IPL') || html.includes('ක්‍රිකට්')) category = 'Sports Live';
      else if (html.includes('Business') || html.includes('ව්‍යාපාරික') || html.includes('සංචිත') || html.includes('ආදායම්')) category = 'Business Live';
      else if (html.includes('Entertainment') || html.includes('විනෝදාස්වාද') || html.includes('චිත්‍රපට') || html.includes('සංගීත')) category = 'Entertainment';
      else if (html.includes('Foreign') || html.includes('විදෙස්') || html.includes('අමෙරිකානු') || html.includes('ඉරාන')) category = 'Foreign News';
      else if (html.includes('Gossip') || html.includes('ගොසිප්')) category = 'Gossip Live';

      if (title && (paragraphs.length > 0 || title.length > 5)) {
        articles.push({
          id: safeId,
          originalId: rawId,
          originalUrl: aUrl,
          titleSi: title,
          date: date,
          category: category,
          paragraphsSi: paragraphs,
          fullTextSi: paragraphs.join('\n\n'),
          originalImageUrl: fullImgUrl,
          localImage: localImgPath
        });
      }
    } catch (err) {
      console.error(`Error scraping ${aUrl}:`, err.message);
    }
  }

  console.log(`Successfully scraped ${articles.length} articles!`);

  fs.writeFileSync(path.join(__dirname, 'scraped_articles.json'), JSON.stringify(articles, null, 2), 'utf8');
  console.log("Articles written to scripts/scraped_articles.json");
}

scrapeFullSite();
