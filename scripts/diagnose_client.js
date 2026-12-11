import { spawn } from 'child_process';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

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
      if (data.method === 'Runtime.consoleAPICalled') {
        const text = data.params.args.map(a => a.value || a.description).join(' ');
        console.log(`[Console ${data.params.type}]:`, text);
      }
      if (data.method === 'Runtime.exceptionThrown') {
        console.error('[Exception]:', data.params.exceptionDetails?.exception?.description || data.params.exceptionDetails?.text);
      }
      if (data.id && callbacks.has(data.id)) {
        const resolve = callbacks.get(data.id);
        callbacks.delete(data.id);
        resolve(data.result);
      }
    };

    ws.onopen = async () => {
      await send('Runtime.enable');
      await send('Page.enable');

      console.log('Waiting 14s for 161MB dev bundle to load and parse in browser...');
      await new Promise(r => setTimeout(r, 14000));

      const diag = await send('Runtime.evaluate', {
        expression: `(() => {
          return {
            hasLankaLive: typeof window.lankaLive !== 'undefined',
            weatherText: document.getElementById('weather-text-val')?.innerText
          };
        })()`,
        returnByValue: true
      });

      console.log('Result after 14s:', diag.result?.value);
      ws.close();
      chromeProc.kill();
      process.exit(0);
    };
  } catch (err) {
    console.error(err);
    chromeProc.kill();
    process.exit(1);
  }
}, 1500);
