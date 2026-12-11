import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outPath = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\homepage-live-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9223',
  '--disable-gpu',
  '--window-size=1560,1100',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9223/json');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    const wsUrl = pageTab.webSocketDebuggerUrl;

    const ws = new globalThis.WebSocket(wsUrl);
    let msgId = 1;
    const send = (method, params = {}) => {
      const id = msgId++;
      ws.send(JSON.stringify({ id, method, params }));
      return id;
    };

    ws.onopen = () => {
      send('Runtime.enable');
      send('Page.enable');

      // Wait 12s for full load in dev mode
      setTimeout(() => {
        send('Runtime.evaluate', {
          expression: `(() => {
            const headlines = Array.from(document.querySelectorAll('.hero-main-title, .hero-sub-title, .article-title, .breaking-ticker-title'))
              .map(el => el.textContent.trim())
              .filter(Boolean)
              .slice(0, 8);
            return { headlines, articlesCount: window.lankaLive?.articles?.length };
          })()`,
          returnByValue: true
        });
      }, 12000);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.result?.result?.value) {
        console.log('Homepage headlines evaluated:', msg.result.result.value);
        setTimeout(() => {
          send('Page.captureScreenshot', { format: 'png' });
        }, 1000);
      }
      if (msg.result?.data) {
        fs.writeFileSync(outPath, Buffer.from(msg.result.data, 'base64'));
        console.log('Screenshot saved successfully to:', outPath);
        ws.close();
        chromeProc.kill();
        process.exit(0);
      }
    };
  } catch (e) {
    console.error('Error:', e.message);
    chromeProc.kill();
    process.exit(1);
  }
}, 1500);
