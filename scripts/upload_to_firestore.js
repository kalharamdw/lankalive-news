import fs from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const config = {
  apiKey: "AIzaSyBMgcyr_fJfG2kGN6GF24ztFwtjjhoq2Ts",
  authDomain: "lanka-live.firebaseapp.com",
  projectId: "lanka-live",
  storageBucket: "lanka-live.firebasestorage.app",
  messagingSenderId: "103442651110",
  appId: "1:103442651110:web:50fbff6c270e6877c56827"
};

async function upload() {
  const pending = JSON.parse(fs.readFileSync('scripts/firestore_pending_articles.json', 'utf8'));
  console.log(`Uploading ${pending.length} new articles to Firebase Firestore...`);

  const app = initializeApp(config);
  const db = getFirestore(app);

  for (let i = 0; i < pending.length; i++) {
    const art = pending[i];
    try {
      const ref = doc(db, 'articles', art.id);
      await setDoc(ref, art, { merge: true });
      console.log(`[${i+1}/${pending.length}] Uploaded: ${art.title.si}`);
    } catch (e) {
      console.error(`Failed ${art.id}:`, e.message);
    }
  }

  console.log('Finished uploading all pending articles to Firestore!');
  process.exit(0);
}

upload().catch(err => {
  console.error('Upload script error:', err);
  process.exit(1);
});
