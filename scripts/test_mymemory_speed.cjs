async function testMyMemoryBatch() {
  const texts = [
    'බස් රථයක ගැටීමෙන් මෙහෙණින් වහන්සේ නමක් අපවත් වෙයි',
    'කොළඹ කොටස් වෙළඳපොළ ඉහළ යයි',
    'හිටපු ජනාධිපති විශේෂ ප්‍රකාශයක් කරයි',
    'ක්‍රිකට් කණ්ඩායමේ නව නායකයා නම් කෙරේ',
    'ඉන්ධන මිල සංශෝධනය අද රාත්‍රියේ'
  ];

  for (let i = 0; i < texts.length; i++) {
    const t0 = Date.now();
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(texts[i])}&langpair=si|en&de=newsdesk${i}@lankalive.lk`;
    const res = await fetch(url);
    const d = await res.json();
    console.log(`[${i}] Status ${d.responseStatus} in ${Date.now() - t0}ms:`, d.responseData?.translatedText);
  }
}
testMyMemoryBatch();
