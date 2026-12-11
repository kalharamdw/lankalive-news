import fs from 'fs';
import path from 'path';

const articlesPath = 'src/data/articles.json';
const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));

// Filter out duplicate news_14
const deduped = articles.filter(a => a.id !== 'news_14');

// Accurate title-based categorization mapping
const categoryOverrides = {
  "news_9": "News Highlights", // සංවිධානාත්මක අපරාධ පනත් කෙටුම්පතට සංශෝධන ගේනවා
  "news_16": "News Highlights", // සංවිධානාත්මක අපරාධ වැළැක්වීමේ පනත් කෙටුම්පතට එරෙහි පෙත්සම්
  "news_11": "News Highlights", // තිඹිරිගස්යාය වර්ෂාපතනය
  "news_12": "News Highlights", // ගම්පහ මහේස්ත්‍රාත්වරයා
  "news_15": "News Highlights", // සංවර්ධන නිලධාරීන් වැඩ වර්ජනයක
  "news_18": "News Highlights", // හිනිදුමට 211mm වැස්ස
  "news_19": "News Highlights", // ගාල්ල ධීවර වරායේ ගින්න
  "news_33": "Gossip Live",    // තුර්කි ගුවන් සේවයට ශ්‍රී ලාංකිකයන්ගෙන් දැවැන්ත ප්‍රහාරයක්
  "news_31": "Gossip Live",    // සංගක්කාරගෙන් ජාත්‍යන්තර ගුවන් සේවයකට චෝදනාවක්
  "news_32": "Gossip Live",    // රාජ්‍ය සේවයේ තනිකඩයන්ට මංගල සේවයක්
  "news_34": "Gossip Live",    // TikTok නිළිය සමාව ඉල්ලයි
  "news_35": "Gossip Live"     // පියුමි හංසමාලිගෙන් ප්‍රතිචාර
};

deduped.forEach(a => {
  if (categoryOverrides[a.id]) {
    a.category = categoryOverrides[a.id];
  }
});

console.log(`Deduped total articles: ${deduped.length}`);

// Count by category
const counts = {};
deduped.forEach(a => { counts[a.category] = (counts[a.category] || 0) + 1; });
console.log("Updated category distribution:", counts);

fs.writeFileSync(articlesPath, JSON.stringify(deduped, null, 2), 'utf8');
console.log("Saved updated articles.json!");
