import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outPath = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\weather-auto-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--disable-gpu',
  '--window-size=1560,900',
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
    const callbacks = new Map();

    const send = (method, params = {}) => {
      const id = msgId++;
      return new Promise((resolve) => {
        callbacks.set(id, resolve);
        ws.send(JSON.stringify({ id, method, params }));
      });
    };

    ws.onmessage = (evt) => {
      const data = JSON.parse(evt.data);
      if (data.id && callbacks.has(data.id)) {
        const resolve = callbacks.get(data.id);
        callbacks.delete(data.id);
        resolve(data.result);
      }
    };

    ws.onopen = async () => {
      await send('Runtime.enable');
      await send('Page.enable');

      console.log('Waiting 14s for client initialization...');
      await new Promise(r => setTimeout(r, 14000));

      // 1. Verify dropdown modal is gone
      const checkRes = await send('Runtime.evaluate', {
        expression: `(() => {
          const dropdown = document.getElementById('weather-city-dropdown');
          const indicator = document.getElementById('weather-indicator');
          return {
            dropdownExists: Boolean(dropdown),
            weatherText: document.getElementById('weather-text-val')?.innerText,
            tooltipTitle: indicator?.getAttribute('title')
          };
        })()`,
        returnByValue: true
      });

      console.log('\n--- Status on Load ---');
      console.log('Is #weather-city-dropdown present in DOM:', checkRes.result?.value?.dropdownExists);
      console.log('Initial Weather:', checkRes.result?.value?.weatherText?.replace(/\n/g, ' '));
      console.log('Tooltip Title:', checkRes.result?.value?.tooltipTitle);

      // 2. Simulate User Location Allowed (e.g. Kandy: lat 7.2906, lon 80.6337)
      console.log('\n--- Simulating User Allowing Location (Kandy, Sri Lanka) ---');
      const kandyRes = await send('Runtime.evaluate', {
        expression: `(async () => {
          await window.lankaLive.fetchLiveLocationAndWeather({ lat: 7.2906, lon: 80.6337 });
          return {
            weatherText: document.getElementById('weather-text-val')?.innerText,
            tooltipTitle: document.getElementById('weather-indicator')?.getAttribute('title')
          };
        })()`,
        awaitPromise: true,
        returnByValue: true
      });

      console.log('Updated Weather for Kandy:', kandyRes.result?.value?.weatherText?.replace(/\n/g, ' '));
      console.log('Updated Tooltip for Kandy:', kandyRes.result?.value?.tooltipTitle);

      // 3. Simulate User Clicking Weather Indicator in Galle (lat: 6.0535, lon: 80.2210)
      console.log('\n--- Simulating User in Galle, Sri Lanka ---');
      const galleRes = await send('Runtime.evaluate', {
        expression: `(async () => {
          await window.lankaLive.fetchLiveLocationAndWeather({ lat: 6.0535, lon: 80.2210 });
          return {
            weatherText: document.getElementById('weather-text-val')?.innerText,
            tooltipTitle: document.getElementById('weather-indicator')?.getAttribute('title')
          };
        })()`,
        awaitPromise: true,
        returnByValue: true
      });

      console.log('Updated Weather for Galle:', galleRes.result?.value?.weatherText?.replace(/\n/g, ' '));
      console.log('Updated Tooltip for Galle:', galleRes.result?.value?.tooltipTitle);

      // Capture screenshot of the top finance bar and header
      const shot = await send('Page.captureScreenshot', {
        format: 'png',
        clip: { x: 0, y: 0, width: 1560, height: 260, scale: 1 }
      });

      if (shot && shot.data) {
        fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
        console.log('\nVerified screenshot saved to:', outPath);
      }

      ws.close();
      chromeProc.kill();
      process.exit(0);
    };

    ws.onerror = (err) => {
      console.error(err);
      chromeProc.kill();
      process.exit(1);
    };
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 1500);
