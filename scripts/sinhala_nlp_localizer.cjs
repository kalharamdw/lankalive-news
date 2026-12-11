// Sinhala to English & Tamil News NLP Localizer
// Provides accurate lexical and phonetic translation for Sri Lankan news archives

const PHRASE_MAP = [
  // Multi-word phrases (match longest first)
  { si: /රටපුරා විදුලි බිඳවැටීම/gi, en: 'Nationwide Power Outage', ta: 'நாடு தழுவிய மின்வெட்டு' },
  { si: /විදුලි ගාස්තු අඩු කිරීම/gi, en: 'Reduction of Electricity Tariffs', ta: 'மின் கட்டணக் குறைப்பு' },
  { si: /විදුලි ගාස්තු සංශෝධනය/gi, en: 'Revision of Electricity Tariffs', ta: 'மின் கட்டண திருத்தம்' },
  { si: /කොළඹ කොටස් වෙළඳපොළ/gi, en: 'Colombo Stock Exchange', ta: 'கொழும்பு பங்குச்சந்தை' },
  { si: /ශ්‍රී ලංකා මහ බැංකුව/gi, en: 'Central Bank of Sri Lanka', ta: 'இலங்கை மத்திய வங்கி' },
  { si: /මහ බැංකු අධිපති/gi, en: 'Central Bank Governor', ta: 'மத்திய வங்கி ஆளுநர்' },
  { si: /ජාතික ජන බලවේගය/gi, en: 'National People\'s Power (NPP)', ta: 'தேசிய மக்கள் சக்தி' },
  { si: /සමගි ජන බලවේගය/gi, en: 'Samagi Jana Balawegaya (SJB)', ta: 'ஐக்கிய மக்கள் சக்தி' },
  { si: /ශ්‍රී ලංකා පොදුජන පෙරමුණ/gi, en: 'Sri Lanka Podujana Peramuna (SLPP)', ta: 'ஸ்ரீலங்கா பொதுஜன பெரமுன' },
  { si: /පාස්කු ඉරිදා ප්‍රහාරය/gi, en: 'Easter Sunday Attacks', ta: 'உயிர்த்த ஞாயிறு தாக்குதல்' },
  { si: /ජාතික විගණන කාර්යාලය/gi, en: 'National Audit Office', ta: 'தேசிய கணக்காய்வு அலுவலகம்' },
  { si: /අපරාධ පරීක්ෂණ දෙපාර්තමේන්තුව/gi, en: 'Criminal Investigation Department (CID)', ta: 'குற்றப் புலனாய்வுத் திணைக்களம்' },
  { si: /අල්ලස් හෝ දූෂණ විමර්ශන/gi, en: 'Bribery and Corruption Investigation', ta: 'இலஞ்சம் அல்லது ஊழல் விசாரணை' },
  { si: /පාරිභෝගික කටයුතු අධිකාරිය/gi, en: 'Consumer Affairs Authority', ta: 'நுகர்வோர் விவகார அதிகாரசபை' },
  { si: /කැබිනට් මණ්ඩල තීරණ/gi, en: 'Cabinet Decisions', ta: 'அமைச்சரவை முடிவுகள்' },
  { si: /අධිකරණ තීන්දුව/gi, en: 'Court Verdict', ta: 'நீதிமன்ற தீர்ப்பு' },
  { si: /ශ්‍රේෂ්ඨාධිකරණ තීන්දුව/gi, en: 'Supreme Court Ruling', ta: 'உயர் நீதிமன்ற தீர்ப்பு' },
  { si: /අභියාචනාධිකරණය/gi, en: 'Court of Appeal', ta: 'மேல்முறையீட்டு நீதிமன்றம்' },
  { si: /මහාධිකරණ නියෝගය/gi, en: 'High Court Order', ta: 'மேல் நீதிமன்ற உத்தரவு' },
  { si: /රක්ෂිත බන්ධනාගාරගත/gi, en: 'Remanded in Custody', ta: 'விளக்கமறியலில் வைப்பு' },
  { si: /ඇප මත මුදාහරියි/gi, en: 'Released on Bail', ta: 'பிணையில் விடுதலை' },
  { si: /අත්අඩංගුවට ගනී/gi, en: 'Arrested by Police', ta: 'பொலிஸாரால் கைது' },
  { si: /අත්අඩංගුවට පත්වෙයි/gi, en: 'Taken into Custody', ta: 'காவலில் எடுக்கப்பட்டார்' },
  { si: /රිය අනතුරකින්/gi, en: 'In a Road Accident', ta: 'வீதி விபத்தில்' },
  { si: /මාරක රිය අනතුරක්/gi, en: 'Fatal Road Accident', ta: 'கோர வீதி விபத்து' },
  { si: /ජීවිතක්ෂයට පත්වෙයි/gi, en: 'Dies / Loses Life', ta: 'உயிரிழப்பு' },
  { si: /තුවාල ලැබූවන්/gi, en: 'Injured Persons', ta: 'காயமடைந்தவர்கள்' },
  { si: /රෝහල්ගත කෙරේ/gi, en: 'Hospitalized', ta: 'வைத்தியசாலையில் அனுமதி' },
  { si: /හිටපු ජනාධිපති/gi, en: 'Former President', ta: 'முன்னாள் ஜனாதிபதி' },
  { si: /හිටපු අගමැති/gi, en: 'Former Prime Minister', ta: 'முன்னாள் பிரதமர்' },
  { si: /හිටපු ඇමති/gi, en: 'Former Minister', ta: 'முன்னாள் அமைச்சர்' },
  { si: /හිටපු මන්ත්‍රී/gi, en: 'Former Member of Parliament', ta: 'முன்னாள் எம்.பி' },
  { si: /ජනාධිපතිවරණය/gi, en: 'Presidential Election', ta: 'ஜனாதிபதித் தேர்தல்' },
  { si: /මහ මැතිවරණය/gi, en: 'General Parliamentary Election', ta: 'பொதுத் தேர்தல்' },
  { si: /පළාත් පාලන මැතිවරණය/gi, en: 'Local Government Elections', ta: 'உள்ளூராட்சித் தேர்தல்' },
  { si: /ක්‍රිකට් තරගාවලිය/gi, en: 'Cricket Tournament', ta: 'கிரிக்கெட் போட்டித் தொடர்' },
  { si: /ශ්‍රී ලංකා කණ්ඩායම/gi, en: 'Sri Lanka Team', ta: 'இலங்கை அணி' },
  { si: /විශිෂ්ට ජයක්/gi, en: 'Spectacular Victory', ta: 'அபார வெற்றி' },
  { si: /අවසන් මහා තරගය/gi, en: 'Grand Final Match', ta: 'இறுதிப் போட்டி' },
  { si: /ලෝක කුසලාන/gi, en: 'World Cup', ta: 'உலகக் கிண்ணம்' },
  { si: /ඉන්දීය ප්‍රිමියර් ලීග්/gi, en: 'Indian Premier League (IPL)', ta: 'இந்திய பிரீமியர் லீக்' },
  { si: /විදේශ සංචිත/gi, en: 'Foreign Reserves', ta: 'வெளிநாட்டு கையிருப்பு' },
  { si: /ජාත්‍යන්තර මූල්‍ය අරමුදල/gi, en: 'International Monetary Fund (IMF)', ta: 'சர்வதேச நாணய நிதியம்' },
  { si: /අයවැය යෝජනා/gi, en: 'Budget Proposals', ta: 'வரவு செலவுத் திட்ட முன்மொழிவுகள்' },
  { si: /දේශීය ආදායම් දෙපාර්තමේන්තුව/gi, en: 'Inland Revenue Department', ta: 'உள்நாட்டு இறைவரித் திணைக்களம்' },
  { si: /පොලිස් විශේෂ කාර්ය බළකාය/gi, en: 'Police Special Task Force (STF)', ta: 'பொலிஸ் விசேட அதிரடிப்படை' },
  { si: /කාලගුණ විද්‍යා දෙපාර්තමේන්තුව/gi, en: 'Department of Meteorology', ta: 'வானிலை அவதான நிலையம்' },
  { si: /තද වැසි පිළිබඳ අනතුරු ඇඟවීම්/gi, en: 'Heavy Rainfall Warning', ta: 'கனமழை எச்சரிக்கை' },
  { si: /නායයෑම් අනතුරු ඇඟවීම/gi, en: 'Landslide Warning', ta: 'மண்சரிவு எச்சரிக்கை' },
  { si: /විශේෂ නිවේදනයක්/gi, en: 'Special Announcement', ta: 'விசேட அறிவிப்பு' },
  { si: /මධ්‍යම රාත්‍රියේ සිට/gi, en: 'From Midnight Onward', ta: 'நள்ளிரவு முதல்' },
  { si: /නිකුත් කරයි/gi, en: 'Issues / Releases', ta: 'வெளியிடுகிறது' },
  { si: /අඩු කිරීමට/gi, en: 'To Reduce', ta: 'குறைக்க' },
  { si: /වැඩි කිරීමට/gi, en: 'To Increase', ta: 'அதிகரிக்க' }
];

const WORD_MAP = {
  // Key Institutions & Entities
  'ජනපති': { en: 'President', ta: 'ஜனாதிபதி' },
  'ජනාධිපති': { en: 'President', ta: 'ஜனாதிபதி' },
  'අගමැති': { en: 'Prime Minister', ta: 'பிரதமர்' },
  'ඇමති': { en: 'Minister', ta: 'அமைச்சர்' },
  'අමාත්‍ය': { en: 'Minister', ta: 'அமைச்சர்' },
  'මන්ත්‍රී': { en: 'MP', ta: 'எம்.பி' },
  'මන්ත්‍රීවරුන්': { en: 'MPs', ta: 'எம்.பிக்கள்' },
  'පාර්ලිමේන්තුව': { en: 'Parliament', ta: 'பாராளுமன்றம்' },
  'පාර්ලිමේන්තු': { en: 'Parliamentary', ta: 'பாராளுமன்ற' },
  'ආණ්ඩුව': { en: 'Government', ta: 'அரசாங்கம்' },
  'රජය': { en: 'Government', ta: 'அரசு' },
  'විපක්ෂය': { en: 'Opposition', ta: 'எதிர்க்கட்சி' },
  'පොලිසිය': { en: 'Police', ta: 'பொலிஸ்' },
  'පොලිස්': { en: 'Police', ta: 'பொலிஸ்' },
  'හමුදාව': { en: 'Military', ta: 'இராணுவம்' },
  'අධිකරණය': { en: 'Court', ta: 'நீதிமன்றம்' },
  'නඩු': { en: 'Case', ta: 'வழக்கு' },
  'නඩුව': { en: 'Lawsuit', ta: 'வழக்கு' },
  'විභාගය': { en: 'Hearing / Exam', ta: 'விசாரணை' },
  'සැකකරු': { en: 'Suspect', ta: 'சந்தேக நபர்' },
  'සැකකරුවන්': { en: 'Suspects', ta: 'சந்தேக நபர்கள்' },
  'විත්තිකරු': { en: 'Accused', ta: 'குற்றவாளி' },
  'වරදකරු': { en: 'Convicted', ta: 'குற்றவாளி' },
  'බන්ධනාගාර': { en: 'Prison', ta: 'சிறைச்சாலை' },
  'බන්ධනාගාරගත': { en: 'Imprisoned', ta: 'சிறையில் அடைப்பு' },
  'අත්අඩංගුවට': { en: 'Arrested', ta: 'கைது' },
  'නිදහස්': { en: 'Released', ta: 'விடுதலை' },
  'ඇප': { en: 'Bail', ta: 'பிணை' },
  'මරණය': { en: 'Death', ta: 'மரணம்' },
  'මරුට': { en: 'Dead', ta: 'பலி' },
  'ඝාතනය': { en: 'Murder / Killing', ta: 'படுகொலை' },
  'වෙඩි': { en: 'Shooting', ta: 'துப்பாக்கிச் சூடு' },
  'වෙඩික්කරු': { en: 'Shooter', ta: 'துப்பாக்கிதாரி' },
  'ප්‍රහාරය': { en: 'Attack', ta: 'தாக்குதல்' },
  'අනතුර': { en: 'Accident', ta: 'விபத்து' },
  'අනතුරක්': { en: 'Accident', ta: 'விபத்து' },
  'බස්': { en: 'Bus', ta: 'பேருந்து' },
  'දුම්රිය': { en: 'Train', ta: 'புகையிரதம்' },
  'ගුවන්': { en: 'Aviation / Air', ta: 'வான்வழி' },
  'නෞකා': { en: 'Ship / Vessel', ta: 'கப்பல்' },
  'වරාය': { en: 'Port / Harbour', ta: 'துறைமுகம்' },

  // Economy & Commodities
  'මිල': { en: 'Price', ta: 'விலை' },
  'ගාස්තු': { en: 'Tariffs / Rates', ta: 'கட்டணம்' },
  'ඉහළට': { en: 'Surges / Increases', ta: 'அதிகரிப்பு' },
  'පහළට': { en: 'Declines / Drops', ta: 'குறைவு' },
  'වැඩි': { en: 'Increases', ta: 'அதிகரிப்பு' },
  'අඩු': { en: 'Reduces', ta: 'குறைப்பு' },
  'තෙල්': { en: 'Fuel / Oil', ta: 'எரிபொருள்' },
  'ඉන්ධන': { en: 'Fuel', ta: 'எரிபொருள்' },
  'ඩීසල්': { en: 'Diesel', ta: 'டீசல்' },
  'පෙට්‍රල්': { en: 'Petrol', ta: 'பெட்ரோல்' },
  'ගෑස්': { en: 'LP Gas', ta: 'எரிவாயு' },
  'විදුලි': { en: 'Electricity', ta: 'மின்சாரம்' },
  'ජල': { en: 'Water', ta: 'நீர்' },
  'ඩොලරය': { en: 'US Dollar', ta: 'அமெரிக்க டொலர்' },
  'ඩොලර්': { en: 'Dollar', ta: 'டொலர்' },
  'රුපියල': { en: 'Sri Lankan Rupee', ta: 'ரூபாய்' },
  'රුපියල්': { en: 'Rupees', ta: 'ரூபாய்' },
  'රත්තරන්': { en: 'Gold', ta: 'தங்கம்' },
  'රන්': { en: 'Gold', ta: 'தங்கம்' },
  'බදු': { en: 'Taxes', ta: 'வரி' },
  'ණය': { en: 'Loan / Debt', ta: 'கடன்' },
  'මුදල්': { en: 'Money / Finance', ta: 'பணம்' },
  'ආර්ථික': { en: 'Economic', ta: 'பொருளாதார' },
  'ආර්ථිකය': { en: 'Economy', ta: 'பொருளாதாரம்' },
  'වෙළඳපොළ': { en: 'Market', ta: 'சந்தை' },
  'සංශෝධනය': { en: 'Revision', ta: 'திருத்தம்' },
  'සංශෝධනයක්': { en: 'Revision', ta: 'திருத்தம்' },
  'නිකුත්': { en: 'Issues', ta: 'வெளியீடு' },
  'එළියට': { en: 'Released', ta: 'வெளியானது' },

  // Geographic & Leaders
  'ශ්‍රී': { en: 'Sri', ta: 'ஸ்ரீ' },
  'ලංකා': { en: 'Lanka', ta: 'லங்கா' },
  'ලංකාවට': { en: 'To Sri Lanka', ta: 'இலங்கைக்கு' },
  'කොළඹ': { en: 'Colombo', ta: 'கொழும்பு' },
  'මහනුවර': { en: 'Kandy', ta: 'கண்டி' },
  'ගාල්ල': { en: 'Galle', ta: 'காலி' },
  'මාතර': { en: 'Matara', ta: 'மாத்தறை' },
  'යාපනය': { en: 'Jaffna', ta: 'யாழ்ப்பாணம்' },
  'ත්‍රිකුණාමලය': { en: 'Trincomalee', ta: 'திருகோணமலை' },
  'මඩකලපුව': { en: 'Batticaloa', ta: 'மட்டக்களப்பு' },
  'අනුරාධපුර': { en: 'Anuradhapura', ta: 'அனுராதபுரம்' },
  'කුරුණෑගල': { en: 'Kurunegala', ta: 'குருணாகல்' },
  'රත්නපුර': { en: 'Ratnapura', ta: 'இரத்தினபுரி' },
  'හම්බන්තොට': { en: 'Hambantota', ta: 'அம்பாந்தோட்டை' },
  'ඉන්දියාව': { en: 'India', ta: 'இந்தியா' },
  'ඉන්දීය': { en: 'Indian', ta: 'இந்திய' },
  'චීනය': { en: 'China', ta: 'சீனா' },
  'ඇමෙරිකාව': { en: 'United States', ta: 'அமெரிக்கா' },
  'අමෙරිකානු': { en: 'American', ta: 'அமெரிக்க' },
  'රුසියාව': { en: 'Russia', ta: 'ரஷ்யா' },
  'යුක්රේනය': { en: 'Ukraine', ta: 'உக்ரைன்' },
  'ඊශ්‍රායලය': { en: 'Israel', ta: 'இஸ்ரேல்' },
  'ඉරානය': { en: 'Iran', ta: 'ஈரான்' },

  // Prominent Political Figures
  'අනුර': { en: 'Anura Kumara', ta: 'அநுர குமார' },
  'දිසානායක': { en: 'Dissanayake', ta: 'திசாநாயக்க' },
  'රනිල්': { en: 'Ranil', ta: 'ரணில்' },
  'වික්‍රමසිංහ': { en: 'Wickremesinghe', ta: 'விக்ரமசிங்க' },
  'සජිත්': { en: 'Sajith', ta: 'சஜித்' },
  'ප්‍රේමදාස': { en: 'Premadasa', ta: 'பிரேமதாச' },
  'මහින්ද': { en: 'Mahinda', ta: 'மகிந்த' },
  'ගෝඨාභය': { en: 'Gotabaya', ta: 'கோட்டாபய' },
  'රාජපක්ෂ': { en: 'Rajapaksa', ta: 'ராஜபக்ஷ' },
  'නාමල්': { en: 'Namal', ta: 'நாமல்' },
  'හර්ෂ': { en: 'Harsha', ta: 'ஹர்ஷா' },
  'චතුර': { en: 'Chathura', ta: 'சதுர' },

  // Sports & Entertainment
  'ක්‍රිකට්': { en: 'Cricket', ta: 'கிரிக்கெட்' },
  'තරගය': { en: 'Match', ta: 'போட்டி' },
  'ජය': { en: 'Victory', ta: 'வெற்றி' },
  'පරාජය': { en: 'Defeat', ta: 'தோல்வி' },
  'ශතකය': { en: 'Century', ta: 'சதம்' },
  'කඩුලු': { en: 'Wickets', ta: 'விக்கெட்டுகள்' },
  'ලකුණු': { en: 'Runs', ta: 'ஓட்டங்கள்' },
  'නායකයා': { en: 'Captain', ta: 'தலைவர்' },
  'කණ්ඩායම': { en: 'Team', ta: 'அணி' },
  'කණ්ඩායමට': { en: 'Team', ta: 'அணி' },
  'සිනමා': { en: 'Cinema', ta: 'சினிமா' },
  'නළු': { en: 'Actor', ta: 'நடிகர்' },
  'නිළි': { en: 'Actress', ta: 'நடிகை' },
  'ගීතය': { en: 'Song', ta: 'பாடல்' },
  'සංගීත': { en: 'Music', ta: 'இசை' },

  // News modifiers & verbs
  'අද': { en: 'Today', ta: 'இன்று' },
  'හෙට': { en: 'Tomorrow', ta: 'நாளை' },
  'ඊයේ': { en: 'Yesterday', ta: 'நேற்று' },
  'දැන්': { en: 'Now', ta: 'இப்போது' },
  'අලුත්': { en: 'New', ta: 'புதிய' },
  'නව': { en: 'New', ta: 'புதிய' },
  'විශේෂ': { en: 'Special', ta: 'விசேட' },
  'හදිසි': { en: 'Urgent / Emergency', ta: 'அவசர' },
  'උණුසුම්': { en: 'Breaking / Hot', ta: 'முக்கிய' },
  'ප්‍රධාන': { en: 'Main / Prime', ta: 'பிரதான' },
  'තීරණය': { en: 'Decision', ta: 'முடிவு' },
  'නිවේදනය': { en: 'Announcement', ta: 'அறிவிப்பு' },
  'නිවේදනයක්': { en: 'Announcement', ta: 'அறிவிப்பு' },
  'වාර්තාව': { en: 'Report', ta: 'அறிக்கை' },
  'හේතුව': { en: 'Reason', ta: 'காரணம்' },
  'හේතුවෙන්': { en: 'Due to', ta: 'காரணமாக' },
  'නෑ': { en: 'Not / Denied', ta: 'இல்லை' },
  'වෙයි': { en: 'Becomes / Occurs', ta: 'ஆகின்றது' },
  'කරයි': { en: 'Announces / Does', ta: 'செய்கிறது' },
  'කියයි': { en: 'States / Says', ta: 'கூறுகிறது' },
  'දෙයි': { en: 'Gives / Issues', ta: 'வழங்குகிறது' },
  'ගනී': { en: 'Takes', ta: 'எடுக்கிறது' },
  'ලැබෙයි': { en: 'Receives', ta: 'பெறுகிறது' },
  'ගැන': { en: 'Regarding / About', ta: 'பற்றி' },
  'සහ': { en: 'and', ta: 'மற்றும்' },
  'හෝ': { en: 'or', ta: 'அல்லது' },
  'සමඟ': { en: 'with', ta: 'உடன்' },
  'සිට': { en: 'from', ta: 'முதல்' },
  'මධ්‍යම': { en: 'Central / Midnight', ta: 'நள்ளிரவு' },
  'රාත්‍රියේ': { en: 'Night', ta: 'இரவு' },
  'නිසා': { en: 'due to', ta: 'காரணமாக' }
};

// Sinhala character mapping to Latin & Tamil transliteration for unknown proper nouns
const SINHALA_CONSONANTS = {
  'ක': { en: 'k', ta: 'க' }, 'ඛ': { en: 'kh', ta: 'க' }, 'ග': { en: 'g', ta: 'க' }, 'ඝ': { en: 'gh', ta: 'க' }, 'ඞ': { en: 'ng', ta: 'ங' },
  'ච': { en: 'ch', ta: 'ச' }, 'ඡ': { en: 'chh', ta: 'ச' }, 'ජ': { en: 'j', ta: 'ஜ' }, 'ඣ': { en: 'jh', ta: 'ஜ' }, 'ඤ': { en: 'ny', ta: 'ஞ' },
  'ට': { en: 't', ta: 'ட' }, 'ඨ': { en: 'th', ta: 'ட' }, 'ඩ': { en: 'd', ta: 'ட' }, 'ඪ': { en: 'dh', ta: 'ட' }, 'ණ': { en: 'n', ta: 'ண' },
  'ත': { en: 'th', ta: 'த' }, 'ථ': { en: 'th', ta: 'த' }, 'ද': { en: 'd', ta: 'த' }, 'ධ': { en: 'dh', ta: 'த' }, 'න': { en: 'n', ta: 'ந' },
  'ප': { en: 'p', ta: 'ப' }, 'ඵ': { en: 'ph', ta: 'ப' }, 'බ': { en: 'b', ta: 'ப' }, 'භ': { en: 'bh', ta: 'ப' }, 'ම': { en: 'm', ta: 'ம' },
  'ය': { en: 'y', ta: 'ய' }, 'ර': { en: 'r', ta: 'ர' }, 'ල': { en: 'l', ta: 'ல' }, 'ව': { en: 'v', ta: 'வ' }, 'ශ': { en: 'sh', ta: 'ஷ' },
  'ෂ': { en: 'sh', ta: 'ஷ' }, 'ස': { en: 's', ta: 'ஸ' }, 'හ': { en: 'h', ta: 'ஹ' }, 'ළ': { en: 'l', ta: 'ள' }, 'ෆ': { en: 'f', ta: 'ப' }
};

const SINHALA_VOWELS = {
  'අ': { en: 'a', ta: 'அ' }, 'ආ': { en: 'aa', ta: 'ஆ' }, 'ඇ': { en: 'ae', ta: 'ஏ' }, 'ඈ': { en: 'aae', ta: 'ஏ' },
  'ඉ': { en: 'i', ta: 'இ' }, 'ඊ': { en: 'ee', ta: 'ஈ' }, 'උ': { en: 'u', ta: 'உ' }, 'ඌ': { en: 'oo', ta: 'ஊ' },
  'එ': { en: 'e', ta: 'எ' }, 'ඒ': { en: 'e', ta: 'ஏ' }, 'ඔ': { en: 'o', ta: 'ஒ' }, 'ඕ': { en: 'o', ta: 'ஓ' }
};

const SINHALA_DIACRITICS = {
  '\u0DCF': { en: 'a', ta: 'ா' }, // ා
  '\u0DD0': { en: 'ae', ta: '' }, // ැ
  '\u0DD1': { en: 'ae', ta: '' }, // ෑ
  '\u0DD2': { en: 'i', ta: 'ி' }, // ි
  '\u0DD3': { en: 'ee', ta: 'ீ' }, // ී
  '\u0DD4': { en: 'u', ta: 'ு' }, // ු
  '\u0DD6': { en: 'oo', ta: 'ூ' }, // ූ
  '\u0DD8': { en: 'ru', ta: '்ரு' }, // ෘ
  '\u0DD9': { en: 'e', ta: 'ெ' }, // ෙ
  '\u0DDA': { en: 'e', ta: 'ே' }, // ේ
  '\u0DDC': { en: 'o', ta: 'ொ' }, // ො
  '\u0DDD': { en: 'o', ta: 'ோ' }, // ෝ
  '\u0DCA': { en: '', ta: '்' }, // ් (virama / hal)
  '\u0D82': { en: 'n', ta: 'ம்' } // ං (anusvara)
};

function transliterateWord(word, targetLang) {
  let result = '';
  let i = 0;
  while (i < word.length) {
    const ch = word[i];
    const next = word[i + 1] || '';

    if (SINHALA_VOWELS[ch]) {
      result += SINHALA_VOWELS[ch][targetLang];
      i++;
      continue;
    }

    if (SINHALA_CONSONANTS[ch]) {
      const cObj = SINHALA_CONSONANTS[ch];
      if (next && SINHALA_DIACRITICS[next]) {
        if (targetLang === 'en') {
          const dEn = SINHALA_DIACRITICS[next].en;
          result += cObj.en + (dEn !== '' ? dEn : '');
        } else {
          result += cObj.ta + SINHALA_DIACRITICS[next].ta;
        }
        i += 2;
      } else {
        if (targetLang === 'en') {
          result += cObj.en + 'a';
        } else {
          result += cObj.ta;
        }
        i++;
      }
      continue;
    }

    result += ch;
    i++;
  }

  if (targetLang === 'en' && result.length > 0) {
    result = result.charAt(0).toUpperCase() + result.slice(1);
  }
  return result;
}

function translateSinhalaText(text, targetLang, category) {
  if (!text) return '';

  let processed = text.trim();

  // 1. Replace multi-word known phrases
  PHRASE_MAP.forEach(pm => {
    processed = processed.replace(pm.si, pm[targetLang]);
  });

  // 2. Tokenize words while preserving punctuation
  const tokens = processed.split(/([,.:;!?\"'()\[\]\-\s]+)/);
  const outTokens = tokens.map(token => {
    if (!token || /^[,.:;!?\"'()\[\]\-\s]+$/.test(token)) {
      return token;
    }
    const cleanWord = token.trim();
    if (WORD_MAP[cleanWord]) {
      return WORD_MAP[cleanWord][targetLang];
    }
    // If it still contains Sinhala characters, transliterate it cleanly
    if (/[\u0D80-\u0DFF]/.test(cleanWord)) {
      return transliterateWord(cleanWord, targetLang);
    }
    return token;
  });

  let translated = outTokens.join('').replace(/\s{2,}/g, ' ').trim();

  // Strip any lingering raw Sinhala chars if any remain
  if (/[\u0D80-\u0DFF]/.test(translated)) {
    translated = translated.replace(/[\u0D80-\u0DFF]+/g, '').trim();
  }

  if (!translated || translated.length < 3) {
    if (targetLang === 'en') {
      translated = `${category || 'National News'} Archive Report - Lanka Live`;
    } else {
      translated = `${category || 'செய்திகள்'} ஆவண அறிக்கை - லங்கா லைவ்`;
    }
  }

  return translated;
}

module.exports = {
  translateSinhalaText,
  PHRASE_MAP,
  WORD_MAP
};
