import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const homeOut = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\homepage-dec07-verified.png';
const footerOut = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\footer-dec07-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9226',
  '--disable-gpu',
  '--window-size=1560,1000',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9226/json');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    const wsUrl = pageTab.webSocketDebuggerUrl;

    const ws = new globalThis.WebSocket(wsUrl);
    let msgId = 1;
    const pending = new Map();
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };

    ws.onopen = async () => {
      try {
        await call('Runtime.enable');
        await call('Page.enable');
        await new Promise(r => setTimeout(r, 9000));

        // 1. Evaluate homepage articles and footer columns
        const evalRes = await call('Runtime.evaluate', {
          expression: `(() => {
            const totalArticles = window.lankaLive?.articles?.length || 0;
            const top5 = (window.lankaLive?.articles || []).slice(0, 6).map(a => ({
              date: a.date,
              category: a.category,
              title: a.title?.si
            }));
            const footerCols = Array.from(document.querySelectorAll('.footer-main-grid > .footer-col')).map(c => ({
              heading: c.querySelector('.footer-head-title')?.innerText?.trim() || 'Brand/About'
            }));
            const hasRemovedSection = document.body.innerText.includes('විශේෂාංග හා සේවා');
            return { totalArticles, top5, footerCols, hasRemovedSection };
          })()`,
          returnByValue: true
        });
        console.log('VERIFICATION RESULT:', JSON.stringify(evalRes.result?.value, null, 2));

        // 2. Capture homepage screenshot
        const homeShot = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(homeOut, Buffer.from(homeShot.data, 'base64'));
        console.log('Saved homepage screenshot:', homeOut);

        // 3. Scroll to footer and capture screenshot
        await call('Runtime.evaluate', {
          expression: `document.querySelector('.site-footer')?.scrollIntoView({ behavior: 'instant', block: 'end' })`
        });
        await new Promise(r => setTimeout(r, 800));
        const footerShot = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(footerOut, Buffer.from(footerShot.data, 'base64'));
        console.log('Saved footer screenshot:', footerOut);

        ws.close();
        chromeProc.kill();
        process.exit(0);
      } catch (err) {
        console.error('Eval error:', err);
        chromeProc.kill();
        process.exit(1);
      }
    };
  } catch (err) {
    console.error('Connection error:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 2000);
