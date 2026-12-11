import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function downloadFile(url, destPath) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) return false;
    const buffer = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(destPath, buffer);
    return true;
  } catch (err) {
    console.error("Error downloading:", err.message);
    return false;
  }
}

async function addMissing() {
  const articles = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), 'utf8'));

  // 1. Download image 1
  const img1Url = "https://lankalive.lk/apanel/img/static/news/upload/65378-General-News-Web-New-(5).jpg";
  const img1Dest = path.join(rootDir, 'public', 'assets', 'images', 'articles', 'article_49.jpg');
  await downloadFile(img1Url, img1Dest);

  // 2. Download image 2
  const img2Url = "https://lankalive.lk/apanel/img/static/news/upload/65360-General-News-Web-New-(19).jpg";
  const img2Dest = path.join(rootDir, 'public', 'assets', 'images', 'articles', 'article_50.jpg');
  await downloadFile(img2Url, img2Dest);

  const art49 = {
    id: "news_49",
    originalId: "Zjg5ODdmYjk5NTBiMzk3NzhhMTgzMzM4ZDk5MGJhMDA0ZDc4ZGIzNw==",
    originalUrl: "https://lankalive.lk/si/Readmore?newsID=Zjg5ODdmYjk5NTBiMzk3NzhhMTgzMzM4ZDk5MGJhMDA0ZDc4ZGIzNw%3D%3D",
    category: "Sports Live",
    date: "2026-10-26 10:14",
    imageUrl: "/assets/images/articles/article_49.jpg",
    title: {
      si: "ෂදාබ්ගේ සුපිරි ශතකයෙන් පාකිස්තානයට එක් කඩුල්ලක තියුණු ජයක්",
      en: "Shadab's Heroic Century Powers Pakistan to Dramatic 1-Wicket Win Over England",
      ta: "ஷதாபின் அபார சதத்தால் இங்கிலாந்துக்கு எதிராக பாகிஸ்தான் 1 விக்கெட் வித்தியாசத்தில் திரில் வெற்றி"
    },
    summary: {
      si: "පාකිස්තානයේ පැවැත්වෙන තුන්කොන් එක්දින ක්‍රිකට් තරගාවලියේ එංගලන්තය සමඟ පැවැති තරගයෙන් කඩුල්ලක තියුණු ජයක් වාර්තා කිරීමට පාකිස්තාන කණ්ඩායම සමත් විය.",
      en: "Pakistan secured a heart-stopping one-wicket victory against England in the Tri-Nation ODI series, powered by Shadab Khan's remarkable century and a record 10th-wicket stand.",
      ta: "முத்தரப்பு ஒருநாள் தொடரில் இங்கிலாந்துக்கு எதிரான போட்டியில் ஷதாப் கானின் அபார சதம் மற்றும் சாதனை இணைப்பாட்டம் மூலம் பாகிஸ்தான் 1 விக்கெட் வித்தியாசத்தில் வெற்றி பெற்றது."
    },
    content: {
      si: [
        "පාකිස්තානයේ පැවැත්වෙන තුන්කොන් එක්දින ක්‍රිකට් තරගාවලියේ එංගලන්තය සමඟ පැවැති තරගයෙන් කඩුල්ලක තියුණු ජයක් වාර්තා කිරීමට පාකිස්තාන කණ්ඩායම සමත් වුණා. මෙම ජයග්‍රහණයත් සමඟ තරගාවලියේ අවසන් මහා තරගයට සුදුසුකම් ලබාගැනීමට ද පාකිස්තානයට හැකි විය.",
        "තරගයේ පළමුවෙන් පන්දුවට පහරදුන් එංගලන්ත කණ්ඩායම පන්දුවාර 50 අවසානයේ සියලු දෙනා දැවී ලකුණු 241ක් රැස් කළා. එහිදී බෙන් ඩකට් ලකුණු 105ක් ලබාගත් අතර සෑම් කරන් ලකුණු 42ක් රැස් කළා. පන්දු යැවීමේදී ශහීන් ෂා අෆ්රිඩි කඩුලු 4ක් බිඳ හෙළුවා.",
        "පිළිතුරු ඉනිම ක්‍රීඩා කළ පාකිස්තාන කණ්ඩායම පන්දුවාර 47යි පන්දු 1ක් අවසානයේ කඩුලු 9ක් දැවී ලකුණු 242ක් ලබාගනිමින් ජය තහවුරු කරගත්තා. ජයග්‍රහණයේ ප්‍රධානතම වීරයා බවට පත්වූ ෂදාබ් ඛාන් ලකුණු 113ක් රැස් කළ අතර, පාකිස්තානය පරාජයේ අබියස සිටියදී ෂදාබ් ඛාන් සහ හරිෂ් රවුෆ් එක්ව දසවැනි කඩුල්ල සඳහා ලකුණු 89ක නොබිඳුණු ඓතිහාසික සබඳතාවක් ගොඩනැඟුවා.",
        "එක්දින ජාත්‍යන්තර ක්‍රිකට් ඉතිහාසයේ සාර්ථක ලකුණු හඹා යාමකදී දසවැනි කඩුල්ල වෙනුවෙන් වාර්තා වූ ඉහළම සබඳතාව මෙය වන අතර, 1975 වසරේදී කොදෙව් ක්‍රීඩක ඩෙරික් මරේ සහ ඇන්ඩි රොබට්ස් පිහිටවූ ලකුණු 64ක වසර 51ක් පැරණි වාර්තාව මෙලෙස බිඳ වැටුණා."
      ],
      en: [
        "Pakistan recorded an astonishing one-wicket victory over England in the Tri-Nation One Day International tournament, successfully qualifying for the championship final in Rawalpindi.",
        "Batting first, England posted 241 all out in their 50 overs, anchored by a fighting 105 from Ben Duckett and 42 from Sam Curran, while Shaheen Shah Afridi led Pakistan's bowling assault with figures of 4 for 46.",
        "In response, Pakistan seemed down and out at nine wickets down, before Player of the Match Shadab Khan (113 not out) combined with Haris Rauf in an extraordinary, unbroken 89-run partnership for the 10th wicket to chase down 242 in 47.1 overs.",
        "The 89-run stand shattered a 51-year-old world record for the highest 10th-wicket partnership in a successful ODI run-chase, eclipsing the previous benchmark of 64 set by West Indian legends Deryck Murray and Andy Roberts in 1975."
      ],
      ta: [
        "பாகிஸ்தானில் நடைபெற்று வரும் முத்தரப்பு ஒருநாள் கிரிக்கெட் தொடரில் இங்கிலாந்துக்கு எதிரான போட்டியில் 1 விக்கெட் வித்தியாசத்தில் திரில் வெற்றி பெற்று இறுதிப் போட்டிக்கு பாகிஸ்தான் தகுதி பெற்றது.",
        "முதலில் துடுப்பெடுத்தாடிய இங்கிலாந்து அணி 50 ஓவர்களில் 241 ஓட்டங்களைப் பெற்றது. பென் டக்கெட் 105 ஓட்டங்களையும், சாம் கரன் 42 ஓட்டங்களையும் பெற்றனர். பந்துவீச்சில் ஷஹீன் ஷா அப்ரிடி 4 விக்கெட்டுகளை வீழ்த்தினார்.",
        "பதிலளித்த பாகிஸ்தான் அணி 9 விக்கெட்டுகளை இழந்து தோல்வியின் விளிம்பில் இருந்தபோது, ஆட்டநாயகன் ஷதாப் கான் (113 ஓட்டங்கள்) மற்றும் ஹரிஸ் ரவூப் இணைந்து 10வது விக்கெட்டுக்காக ஆட்டமிழக்காமல் 89 ஓட்டங்கள் சேர்த்து அணியை வெற்றி பெறச் செய்தனர்.",
        "வெற்றிகரமான ஒருநாள் இலக்கைத் துரத்தும்போது 10வது விக்கெட்டுக்கு பெறப்பட்ட அதிகபட்ச ஓட்ட இணைப்பாட்டமாக இது அமைந்ததுடன், 1975 ஆம் ஆண்டு மேற்கிந்திய தீவுகளின் டெரிக் முர்ரே மற்றும் ஆண்டி ரொபர்ட்ஸ் படைத்த 64 ஓட்ட சாதனையை 51 ஆண்டுகளுக்குப் பிறகு முறியடித்தது."
      ]
    },
    readTime: "4 min read",
    author: "Lanka Live Sports Desk",
    views: 4890,
    isBreaking: true,
    isFeatured: false
  };

  const art50 = {
    id: "news_50",
    originalId: "YzU2OWIyOGU0ZjVhNzdiNGYzM2I4OTRhMjc1MzAyN2ZiZmEyNDkxZA==",
    originalUrl: "https://lankalive.lk/si/Readmore?newsID=YzU2OWIyOGU0ZjVhNzdiNGYzM2I4OTRhMjc1MzAyN2ZiZmEyNDkxZA%3D%3D",
    category: "Sports Live",
    date: "2026-10-23 10:28",
    imageUrl: "/assets/images/articles/article_50.jpg",
    title: {
      si: "ශ්‍රී ලංකාවේ ඓතිහාසික ජය ඉහළින් සැමරිය යුතුයි - සංගක්කාර",
      en: "Sri Lanka's Historic Rawalpindi Triumph Must Be Celebrated: Kumar Sangakkara",
      ta: "இலங்கையின் வரலாற்றுச் சிறப்புமிக்க வெற்றியை விமரிசையாகக் கொண்டாட வேண்டும்: சங்கக்கார"
    },
    summary: {
      si: "පවන් රත්නායක, දසුන් ශානක, ජනිත් ලියනගේ සහ අවිශ්ක ප්‍රනාන්දුගේ විශිෂ්ට දක්ෂතා හමුවේ ශ්‍රී ලංකා කණ්ඩායම අත්කරගත් ඓතිහාසික ජයග්‍රහණය ඉහළින් සැමරීමට කණ්ඩායමට අයිතියක් ඇති බව කුමාර් සංගක්කාර පවසයි.",
      en: "Cricket icon Kumar Sangakkara praised the national team for chasing down a mammoth 430-run target against England in Rawalpindi, urging long-term vision ahead of the World Cup in South Africa.",
      ta: "இங்கிலாந்துக்கு எதிராக ராவல்பிண்டியில் 430 ஓட்டங்கள் என்ற பிரம்மாண்ட இலக்கை எட்டி இலங்கை பெற்ற வரலாற்று வெற்றியை குமார் சங்கக்கார வெகுவாகப் பாராட்டியுள்ளார்."
    },
    content: {
      si: [
        "පවන් රත්නායක, දසුන් ශානක, ජනිත් ලියනගේ සහ අවිශ්ක ප්‍රනාන්දුගේ විශිෂ්ට දක්ෂතා හමුවේ ශ්‍රී ලංකා කණ්ඩායම අත්කරගත් ඓතිහාසික ජයග්‍රහණය ඉහළින් සැමරීමට කණ්ඩායමට පූර්ණ අයිතියක් ඇති බව හිටපු ශ්‍රී ලංකා ක්‍රිකට් නායක කුමාර් සංගක්කාර ප්‍රකාශ කර සිටිනවා.",
        "සිය ‘X’ ගිණුමේ සටහනක් තබමින් ඔහු පෙන්වා දෙන්නේ ජයග්‍රහණයේ සතුට භුක්ති විඳින අතරම, ඉදිරි අභියෝග ජයගැනීම සඳහා ද කණ්ඩායමේ අවධානය කඩිනමින් යොමු කළ යුතු බවයි.",
        "ලබන වසරේ ඔක්තෝබර් මාසයේදී දකුණු අප්‍රිකාවේ පැවැත්වීමට නියමිත ලෝක කුසලාන ක්‍රිකට් තරගාවලිය ඉලක්ක කරගනිමින් ශ්‍රී ලංකා කණ්ඩායම ශක්තිමත් කිරීමේ දීර්ඝකාලීන සැලසුම් ක්‍රියාත්මක කිරීමේ වගකීම ශ්‍රී ලංකා ක්‍රිකට් බලධාරීන් සතු බව ද සංගක්කාර පෙන්වා දෙනවා.",
        "පාකිස්තාන තුන්කොන් එක්දින ක්‍රිකට් තරගාවලියේ පැවති තරගයෙන් එංගලන්තය ලබාදුන් ලකුණු 430ක දැවැන්ත ඉලක්කය, පන්දුවක් පමණක් ඉතිරිව තිබියදී කඩුලු 8ක් දැවී පසුකර යෑමට ශ්‍රී ලංකා පිතිකරුවන් සමත් වීම ලෝක ක්‍රිකට් ඉතිහාසයේ රන් අකුරින් ලියැවෙන අවස්ථාවක් බව ඔහු අවධාරණය කළා."
      ],
      en: [
        "Legendary Sri Lankan wicketkeeper-batsman and former captain Kumar Sangakkara declared that the national cricket team has earned every right to celebrate their historic run-chase against England in Rawalpindi.",
        "In an insightful analysis shared on his official 'X' handle, Sangakkara highlighted the match-defining knocks played by Pavan Rathnayake, Dasun Shanaka, Janith Liyanage, and Avishka Fernando in hunting down England's staggering 430-run target with one ball to spare.",
        "Sangakkara urged Sri Lanka Cricket (SLC) administrators to harness the momentum and implement a rigorous long-term developmental blueprint targeting the upcoming ICC World Cup scheduled in South Africa next October.",
        "He concluded that consistent strategic planning and high-pressure tactical preparation are imperative to transition such extraordinary individual triumphs into sustained global cricket dominance."
      ],
      ta: [
        "ராவல்பிண்டியில் இங்கிலாந்துக்கு எதிராக பவன் ரத்நாயக்க, தசுன் ஷானக, ஜனித் லியனகே மற்றும் அவிஷ்க பெர்னாண்டோ ஆகியோரின் அபார துடுப்பாட்டத்தின் மூலம் பெற்ற வரலாற்று வெற்றியை இலங்கை அணி கொண்டாடுவதற்கு முழு உரிமை உண்டு என குமார் சங்கக்கார தெரிவித்துள்ளார்.",
        "தனது 'X' பக்கத்தில் பதிவிட்டுள்ள அவர், வெற்றியின் மகிழ்ச்சியை அனுபவிக்கும் அதேவேளையில், எதிர்கால சவால்களை எதிர்கொள்வதற்கும் அணி உடனடியாக தயாராக வேண்டும் எனக் குறிப்பிட்டுள்ளார்.",
        "அடுத்த ஆண்டு ஒக்டோபர் மாதம் தென்னாப்பிரிக்காவில் நடைபெறவுள்ள உலகக் கிண்ண கிரிக்கெட் போட்டியை இலக்காகக் கொண்டு நீண்டகால திட்டங்களை முன்னெடுக்கும் பொறுப்பு இலங்கை கிரிக்கெட் சபைக்கு உள்ளது என சங்கக்கார சுட்டிக்காட்டினார்.",
        "இங்கிலாந்து நிர்ணயித்த 430 ஓட்டங்கள் என்ற பிரம்மாண்ட இலக்கை இன்னும் 1 பந்து மீதமிருக்கையில் எட்டிப்பிடித்தது உலக கிரிக்கெட் வரலாற்றில் பொன்னெழுத்துக்களால் பொறிக்கப்பட வேண்டிய சாதனை எனவும் அவர் கூறினார்."
      ]
    },
    readTime: "3 min read",
    author: "Lanka Live Sports Desk",
    views: 6120,
    isBreaking: false,
    isFeatured: true
  };

  // Add if not already existing
  const exists49 = articles.some(a => a.id === art49.id || a.title.si === art49.title.si);
  if (!exists49) articles.push(art49);

  const exists50 = articles.some(a => a.id === art50.id || a.title.si === art50.title.si);
  if (!exists50) articles.push(art50);

  fs.writeFileSync(path.join(rootDir, 'src', 'data', 'articles.json'), JSON.stringify(articles, null, 2), 'utf8');
  console.log(`Updated articles dataset! Total articles now: ${articles.length}`);
}

addMissing();
