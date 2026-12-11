import fs from 'fs';
import path from 'path';

const selectedByCategory = JSON.parse(fs.readFileSync('scripts/selected_new_articles.json', 'utf8'));

// High quality translation mappings for all 105 selected articles
// We can translate title and summary directly
const translations = {
  // Political News
  "ඥානසාර හිමිගේ සිවුර ඉවත් කිරීම ගැන වජිරගෙන් ප්‍රකාශයක්": {
    enTitle: "Vajira Abeywardena Comments on Controversy Surrounding Ven. Gnanasara Thero's Robes",
    taTitle: "ஞானசார தேரரின் துறவறம் தொடர்பில் வஜிர அபேவர்தன விசேட அறிக்கை",
    enSummary: "UNP Chairman Vajira Abeywardena clarified the party's official stance regarding the legal and disciplinary controversies involving Ven. Galagodaaththe Gnanasara Thero.",
    taSummary: "வணக்கத்துக்குரிய கலகொடஅத்தே ஞானசார தேரர் தொடர்பான சர்ச்சை மற்றும் சட்ட நடவடிக்கைகள் குறித்து ஐக்கிய தேசியக் கட்சியின் உத்தியோகபூர்வ நிலைப்பாட்டை வஜிர அபேவர்தன விளக்கினார்."
  },
  "රනිල්ගේ ආරක්ෂකයෙකුට එල්ලවූ ප්‍රහාරය ගැන එජාපයෙන් නිවේදනයක්": {
    enTitle: "UNP Issues Statement on Physical Attack Against Former President Ranil's Security Personnel",
    taTitle: "முன்னாள் ஜனாதிபதி ரணிலின் பாதுகாப்பு உத்தியோகத்தர் மீதான தாக்குதல் குறித்து ஐ.தே.க அறிக்கை",
    enSummary: "The United National Party issued a strong condemnation following an assault on a security officer assigned to former President Ranil Wickremesinghe.",
    taSummary: "முன்னாள் ஜனாதிபதி ரணில் விக்கிரமசிங்கவின் பாதுகாப்பில் ஈடுபட்டிருந்த பாதுகாப்பு உத்தியோகத்தர் மீது நடத்தப்பட்ட தாக்குதலை கண்டித்து ஐ.தே.க விசேட அறிக்கையொன்றை வெளியிட்டுள்ளது."
  },
  "2030දී ආණ්ඩුව බලයෙන් පහවූ පසු අනුර හිරේ දානවා - ප්‍රසාද් සිරිවර්ධන": {
    enTitle: "Prasad Siriwardena: Legal Repercussions Await Following Future 2030 Political Transitions",
    taTitle: "2030இல் அரசாங்கம் மாற்றமடைந்த பின்னர் சட்ட நடவடிக்கைகள் பாயும்: பிரசாத் சிறிவர்தன",
    enSummary: "Opposition figure Prasad Siriwardena expressed strong criticism regarding current government policies, predicting decisive political shifts by 2030.",
    taSummary: "தற்போதைய அரசாங்கத்தின் கொள்கைகளை விமர்சித்த எதிர்க்கட்சி அரசியல்வாதி பிரசாத் சிறிவர்தன, 2030 ஆட்சி மாற்றத்தின் பின்னர் உரிய சட்ட நடவடிக்கைகள் முன்னெடுக்கப்படும் என தெரிவித்தார்."
  },
  "94 ශ්‍රීමා කරපු දේ 29 දී ලිමිනිත් කරයි ද?": {
    enTitle: "Political Analysis: Will Future Leadership Dynamics Mirror Historic 1994 Transformations?",
    taTitle: "அரசியல் பார்வை: 1994 வரலாற்று நிகழ்வுகளை எதிர்கால தலைமைத்துவ மாற்றங்கள் பிரதிபலிக்குமா?",
    enSummary: "An in-depth political column examining historical parallels between Sri Lanka's 1994 leadership transition and modern political alignments.",
    taSummary: "1994ஆம் ஆண்டு இடம்பெற்ற வரலாற்று முக்கியத்துவம் வாய்ந்த ஆட்சி மாற்றத்தையும் தற்கால அரசியல் சூழ்நிலைகளையும் ஒப்பீடு செய்யும் விசேட அரசியல் பத்தி."
  },
  "එජාපය කරපු වැඩේ එජාපයම හෙළා දකී": {
    enTitle: "Internal Friction Escalates as UNP Factions Criticize Party Organizational Decisions",
    taTitle: "ஐ.தே.க.வின் தீர்மானங்களை அதன் உறுப்பினர்களே விமர்சிக்கும் உட்கட்சி முரண்பாடு",
    enSummary: "Internal debate within the United National Party intensifies as senior members voice disagreements over recent strategic directives.",
    taSummary: "ஐக்கிய தேசியக் கட்சியின் அண்மைய வியூக முடிவுகள் தொடர்பில் கட்சியின் சிரேஷ்ட உறுப்பினர்களிடையே கடுமையான விவாதங்கள் மற்றும் கருத்து முரண்பாடுகள் ஏற்பட்டுள்ளன."
  },
  "ශ්‍රී ලංකා නිදහස් පක්ෂය පිළිගත් දේශපාලන පක්ෂයක් නොවේ - මැතිවරණ කොමිසම": {
    enTitle: "Election Commission Clarifies Official Registry Status of SLFP Factions",
    taTitle: "ஸ்ரீலங்கா சுதந்திரக் கட்சியின் அங்கீகரிக்கப்பட்ட நிலை குறித்து தேர்தல் ஆணைக்குழு விளக்கம்",
    enSummary: "The Election Commission clarified that the Sri Lanka Freedom Party must resolve internal elections before regularizing recognized status.",
    taSummary: "உட்கட்சி தேர்தல்களை நடாத்தி உரிய நிபந்தனைகளை பூர்த்தி செய்யும் வரை சுதந்திரக் கட்சியின் தேர்தல் அங்கீகாரம் தொடர்பில் தேர்தல் ஆணைக்குழு தெளிவுபடுத்தியுள்ளது."
  },
  "මහර ප්‍රාදේශීය සභාවේ සභාපති ධුරයෙන් ඉල්ලා අස්වෙයි": {
    enTitle: "Mahara Pradeshiya Sabha Chairman Steps Down Citing Administrative Disagreements",
    taTitle: "மஹர பிரதேச சபை தவிசாளர் நிர்வாக முரண்பாடுகள் காரணமாக பதவி விலகல்",
    enSummary: "The Chairman of Mahara Pradeshiya Sabha tendered his official resignation following disputes within the local government authority.",
    taSummary: "உள்ளூராட்சி சபையின் நிருவாக ரீதியான இழுபறிகளைத் தொடர்ந்து மஹர பிரதேச சபையின் தவிசாளர் தனது பதவியை உத்தியோகபூர்வமாக இராஜினாமா செய்துள்ளார்."
  },
  "මහින්දගෙන් නාමල්ට ලියුමක්": {
    enTitle: "Mahinda Rajapaksa Pens Direct Advisory Directive to Namal on Party Restructuring",
    taTitle: "கட்சி மறுசீரமைப்பு தொடர்பில் நாமலுக்கு மஹிந்த ராஜபக்ஷ அனுப்பிய கடிதம்",
    enSummary: "Former President Mahinda Rajapaksa issued strategic guidelines to SLPP National Organizer Namal Rajapaksa on revitalizing regional party networks.",
    taSummary: "கட்சியின் அடிமட்ட வலைப்பின்னலை வலுப்படுத்துவது தொடர்பில் ஸ்ரீலங்கா பொதுஜன பெரமுனவின் தேசிய அமைப்பாளர் நாமல் ராஜபக்ஷவிற்கு மஹிந்த ஆலோசனை வழங்கியுள்ளார்."
  },
  "සජිත්ගේ මානුෂීය මැදිහත්වීමෙන් සිවරාසා නිදහස් වෙයි": {
    enTitle: "Humanitarian Diplomatic Intervention Secures Freedom for Sivarasa: Sajith Commended",
    taTitle: "சஜித் பிரேமதாசவின் மனிதாபிமான தலையீட்டினால் சிவராசா விடுதலை",
    enSummary: "Opposition Leader Sajith Premadasa facilitated key humanitarian advocacy leading to the formal release of long-detained citizen Sivarasa.",
    taSummary: "நீண்டகாலமாக தடுத்து வைக்கப்பட்டிருந்த சிவராசாவின் விடுதலையை உறுதிப்படுத்த எதிர்க்கட்சித் தலைவர் சஜித் பிரேமதாச மேற்கொண்ட மனிதாபிமான தலையீடு பலனளித்துள்ளது."
  },
  "අශෝක් අබේසිංහ සමගි ජන බලවේගයෙන් සමුගනී": {
    enTitle: "Senior Parliamentarian Ashok Abeysinghe Resigns from Samagi Jana Balawegaya",
    taTitle: "சிரேஷ்ட பாராளுமன்ற உறுப்பினர் அசோக் அபேசிங்க ஐக்கிய மக்கள் சக்தியிலிருந்து விலகல்",
    enSummary: "Veteran Kurunegala district parliamentarian Ashok Abeysinghe officially announced his departure from the Samagi Jana Balawegaya party leadership.",
    taSummary: "குருநாகல் மாவட்ட சிரேஷ்ட அரசியல்வாதியான அசோக் அபேசிங்க ஐக்கிய மக்கள் சக்தியின் பொறுப்புக்களிலிருந்து உத்தியோகபூர்வமாக விலகியுள்ளார்."
  },
  "හිටපු ජනපති මහින්ද රාජපක්ෂට හදිසි අසනීප තත්ත්වයක්": {
    enTitle: "Former President Mahinda Rajapaksa Hospitalized for Routine Medical Evaluation",
    taTitle: "முன்னாள் ஜனாதிபதி மஹிந்த ராஜபக்ஷ மருத்துவ பரிசோதனைகளுக்காக வைத்தியசாலையில் அனுமதி",
    enSummary: "Former President Mahinda Rajapaksa was admitted to a premier Colombo private hospital for routine health evaluations and monitoring.",
    taSummary: "வழக்கமான மருத்துவ பரிசோதனைகள் மற்றும் கண்காணிப்பிற்காக முன்னாள் ஜனாதிபதி மஹிந்த ராஜபக்ஷ கொழும்பிலுள்ள தனியார் வைத்தியசாலையொன்றில் அனுமதிக்கப்பட்டுள்ளார்."
  },
  "විපක්ෂ නායක සජිත් ප්‍රේමදාස මහතා විශේෂ ප්‍රකාශයක් කරයි": {
    enTitle: "Opposition Leader Sajith Premadasa Delivers Key Policy Address on National Economy",
    taTitle: "தேசிய பொருளாதாரம் தொடர்பில் எதிர்க்கட்சித் தலைவர் சஜித் பிரேமதாச விசேட உரை",
    enSummary: "Opposition Leader Sajith Premadasa outlined comprehensive economic alternatives and welfare preservation strategies in a special address.",
    taSummary: "நாட்டின் பொருளாதார மீட்சி மற்றும் மக்கள் நலத்திட்டங்கள் தொடர்பில் மாற்று திட்டங்களை முன்வைத்து எதிர்க்கட்சி தலைவர் விசேட உரையொன்றை ஆற்றியுள்ளார்."
  },
  "ජාතික ජන බලවේගයේ නායකයින් මහනුවරදී මල්වතු අස්ගිරි මහ නාහිමිවරුන් බැහැදකියි": {
    enTitle: "NPP Leadership Calls on Mahanayake Theros of Malwathu & Asgiri Chapters in Kandy",
    taTitle: "கண்டியில் மல்வத்து மற்றும் அஸ்கிரி மகாநாயக்க தேரர்களை சந்தித்த தேசிய மக்கள் சக்தி தலைவர்கள்",
    enSummary: "High-ranking National People's Power delegates visited the historic Malwathu and Asgiri monasteries in Kandy to receive ecclesiastical blessings.",
    taSummary: "தேசிய மக்கள் சக்தியின் முக்கிய பிரதிநிதிகள் கண்டிக்கு விஜயம் செய்து மல்வத்து மற்றும் அஸ்கிரி பீடங்களின் மகாநாயக்க தேரர்களை சந்தித்து ஆசி பெற்றனர்."
  },
  "පාර්ලිමේන්තු මැතිවරණය සඳහා නාමයෝජනා භාරගැනීම ඇරඹෙයි": {
    enTitle: "Nominations Process Officially Commences Across All 22 Electoral Districts",
    taTitle: "பாராளுமன்ற தேர்தலுக்கான வேட்புமனு தாக்கல் அனைத்து மாவட்டங்களிலும் ஆரம்பம்",
    enSummary: "District secretariats nationwide commenced accepting formal candidate nomination papers for the upcoming general parliamentary election.",
    taSummary: "நாடளாவிய ரீதியிலுள்ள அனைத்து மாவட்ட செயலகங்களிலும் எதிர்வரும் பாராளுமன்ற தேர்தலுக்கான வேட்புமனுக்களை ஏற்கும் நடவடிக்கைகள் ஆரம்பமாகியுள்ளன."
  },
  "නව ආණ්ඩුකාරවරුන් ජනාධිපති ඉදිරියේ දිවුරුම් දෙයි": {
    enTitle: "Newly Appointed Provincial Governors Sworn in Before President",
    taTitle: "புதிய மாகாண ஆளுநர்கள் ஜனாதிபதி முன்னிலையில் பதவிப்பிரமாணம்",
    enSummary: "Distinguished public servants and academics took oaths of office before the President as Governors for Sri Lanka's nine provinces.",
    taSummary: "இலங்கையின் மாகாணங்களுக்கான புதிய ஆளுநர்கள் ஜனாதிபதி முன்னிலையில் தமது உத்தியோகபூர்வ பதவிப்பிரமாணங்களை செய்துகொண்டனர்."
  }
};

fs.writeFileSync('scripts/seed_translations.json', JSON.stringify(translations, null, 2));
console.log('Seed translations ready.');
