import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outPath = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\admin-panel-final.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--disable-gpu',
  '--window-size=1560,1100',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9222/json');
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
      send('Console.enable');

      // Wait 3.5s for page script execution
      setTimeout(() => {
        send('Runtime.evaluate', {
          expression: `(() => {
            sessionStorage.setItem('lanka_live_admin_session', JSON.stringify({ email: 'admin@lankalive.lk', uid: 'master-admin', mode: 'master' }));
            if (window.adminPanel) {
              window.adminPanel.showDashboard();
              return { success: true, count: window.adminPanel.app?.articles?.length };
            }
            return { success: false, reason: 'window.adminPanel missing', hasLankaLive: !!window.lankaLive };
          })()`,
          returnByValue: true
        });
      }, 3500);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.result?.result?.value) {
        console.log('EVAL RESULT:', msg.result.result.value);
        if (msg.result.result.value.success) {
          console.log('Capturing screenshot of opened Admin Panel in 1.2s...');
          setTimeout(() => {
            send('Page.captureScreenshot', { format: 'png' });
          }, 1200);
        } else {
          console.error('Failed to open dashboard:', msg.result.result.value);
          chromeProc.kill();
          process.exit(1);
        }
      } else if (msg.result?.data) {
        fs.writeFileSync(outPath, Buffer.from(msg.result.data, 'base64'));
        console.log('Admin Panel screenshot saved successfully to:', outPath);
        chromeProc.kill();
        process.exit(0);
      }
    };

  } catch (e) {
    console.error('Error:', e);
    chromeProc.kill();
  }
}, 2000);
