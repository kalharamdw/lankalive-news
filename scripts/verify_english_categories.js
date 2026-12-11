import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outPath = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\english-categories-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9224',
  '--disable-gpu',
  '--window-size=1560,900',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9224/json');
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

      setTimeout(() => {
        send('Runtime.evaluate', {
          expression: `(() => {
            const navLinks = Array.from(document.querySelectorAll('.nav-menu-link')).map(el => el.innerText.trim().replace(/\\n/g, ' '));
            const drawerLinks = Array.from(document.querySelectorAll('.drawer-nav-link .drawer-link-text')).map(el => el.innerText.trim());
            const filterPills = Array.from(document.querySelectorAll('.filter-pills-bar .filter-pill-btn')).map(el => el.innerText.trim());
            const cardBadges = Array.from(document.querySelectorAll('.portrait-badge, .compact-cat, .editorial-meta-tag, .pulse-cat')).slice(0, 8).map(el => el.innerText.trim());
            const footerCats = Array.from(document.querySelectorAll('.footer-col [data-footer-cat] .f-cat-title')).map(el => el.innerText.trim());
            return { navLinks, drawerLinks, filterPills, cardBadges, footerCats };
          })()`,
          returnByValue: true
        });
      }, 7000);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.result?.result?.value) {
        console.log('CATEGORIES EVALUATED:');
        console.log(JSON.stringify(msg.result.result.value, null, 2));
        setTimeout(() => {
          send('Page.captureScreenshot', { format: 'png' });
        }, 500);
      }
      if (msg.result?.data) {
        fs.writeFileSync(outPath, Buffer.from(msg.result.data, 'base64'));
        console.log('Screenshot saved successfully to:', outPath);
        ws.close();
        chromeProc.kill();
        process.exit(0);
      }
    };
  } catch (err) {
    console.error('Error in capture:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 3000);
