import fs from 'fs';
import path from 'path';

// Trilingual translation dictionary for frequent Sri Lankan news terms
const dictionary = {
  // Common prefixes & words
  'මැතිවරණ': { en: 'Election', ta: 'தேர்தல்' },
  'කොමිසම': { en: 'Commission', ta: 'ஆணைக்குழு' },
  'ජනාධිපති': { en: 'President', ta: 'ஜனாதிபதி' },
  'අගමැති': { en: 'Prime Minister', ta: 'பிரதமர்' },
  'පාර්ලිමේන්තුව': { en: 'Parliament', ta: 'பாராளுமன்றம்' },
  'අධිකරණය': { en: 'Court', ta: 'நீதிமன்றம்' },
  'ශ්‍රේෂ්ඨාධිකරණය': { en: 'Supreme Court', ta: 'உயர் நீதிமன்றம்' },
  'පොලිසිය': { en: 'Police', ta: 'பொலிஸ்' },
  'අත්අඩංගුවට': { en: 'Arrested', ta: 'கைது' },
  'ඇප': { en: 'Bail', ta: 'பிணை' },
  'විශේෂ': { en: 'Special', ta: 'விசேட' },
  'නිවේදනයක්': { en: 'Statement / Notice', ta: 'அறிவிப்பு' },
  'තීරණය': { en: 'Decision', ta: 'தீர்மானம்' },
  'අමාත්‍ය': { en: 'Minister', ta: 'அமைச்சர்' },
  'සංචාරක': { en: 'Tourism', ta: 'சுற்றுலா' },
  'ආර්ථික': { en: 'Economic', ta: 'பொருளாதார' },
  'වෙළඳපොළ': { en: 'Market', ta: 'சந்தை' },
  'රුපියල': { en: 'Rupee', ta: 'ரூபாய்' },
  'රන්': { en: 'Gold', ta: 'தங்கம்' },
  'ඉන්ධන': { en: 'Fuel', ta: 'எரிபொருள்' },
  'විදුලි': { en: 'Electricity', ta: 'மின்சாரம்' },
  'ක්‍රිකට්': { en: 'Cricket', ta: 'கிரிக்கெட்' },
  'ජය': { en: 'Victory', ta: 'வெற்றி' },
  'පරාජය': { en: 'Defeat', ta: 'தோல்வி' },
  'රිය අනතුරකින්': { en: 'in Road Accident', ta: 'வீதி விபத்தில்' },
  'මියයයි': { en: 'Passes Away / Dies', ta: 'உயிரிழப்பு' },
  'තුවාල': { en: 'Injured', ta: 'காயம்' },
  'වැසි': { en: 'Rainfall / Showers', ta: 'மழை' },
  'කාලගුණ': { en: 'Weather', ta: 'வானிலை' },
  'අනතුරු ඇඟවීමක්': { en: 'Warning', ta: 'எச்சரிக்கை' },
  'සිනමා': { en: 'Cinema', ta: 'சினிமா' },
  'නළු': { en: 'Actor', ta: 'நடிகர்' },
  'නිළි': { en: 'Actress', ta: 'நடிகை' },
};

export { dictionary };
