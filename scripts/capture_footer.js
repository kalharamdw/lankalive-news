import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outPath = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\footer-redesigned-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9225',
  '--disable-gpu',
  '--window-size=1560,1100',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9225/json');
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

      // Wait 12s for full page load in dev mode, then scroll to footer
      setTimeout(() => {
        send('Runtime.evaluate', {
          expression: `(() => {
            const footer = document.querySelector('.site-footer');
            if (footer) {
              footer.scrollIntoView({ behavior: 'instant', block: 'end' });
              return { found: true, offsetTop: footer.offsetTop };
            }
            return { found: false };
          })()`,
          returnByValue: true
        });
      }, 12000);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.result?.result?.value) {
        console.log('Scrolled to footer:', msg.result.result.value);
        setTimeout(() => {
          send('Page.captureScreenshot', { format: 'png' });
        }, 1200);
      }
      if (msg.result?.data) {
        fs.writeFileSync(outPath, Buffer.from(msg.result.data, 'base64'));
        console.log('Footer screenshot saved successfully to:', outPath);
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
