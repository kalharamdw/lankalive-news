import { spawn } from 'child_process';
import fs from 'fs';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const majorOut = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\breaking-major-verified.png';
const flashOut = 'C:\\Users\\livem\\.gemini\\antigravity\\brain\\8186e496-1116-40a9-87ee-c5e59f0a5a2b\\breaking-flash-verified.png';

const chromeProc = spawn(chrome, [
  '--headless=new',
  '--remote-debugging-port=9227',
  '--disable-gpu',
  '--window-size=1560,1040',
  'http://localhost:3000'
]);

setTimeout(async () => {
  try {
    const listRes = await fetch('http://localhost:9227/json');
    const tabs = await listRes.json();
    const pageTab = tabs.find(t => t.type === 'page');
    const ws = new globalThis.WebSocket(pageTab.webSocketDebuggerUrl);
    let msgId = 1;
    const pending = new Map();
    const call = (method, params = {}) => new Promise((resolve, reject) => {
      const id = msgId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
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
        await new Promise(r => setTimeout(r, 8500));

        // Preview 1: Active Major Breaking News Takeover (purely in-memory for screenshot verification)
        await call('Runtime.evaluate', {
          expression: `(() => {
            const topArt = window.lankaLive.articles[0];
            const mockEvent = {
              isActive: true,
              title: topArt.title.si,
              subtitle: 'අධික වර්ෂාව හේතුවෙන් ඇතිවූ හදිසි තත්ත්වය පිළිබඳව ලංකා ලයිව් පුවත් කාමරයෙන් සජීවී විශේෂ ආවරණය',
              badgeText: 'විශේෂ උණුසුම් පුවත් සජීවී ආවරණය',
              imageUrl: topArt.imageUrl,
              content: topArt.content.si,
              articleId: topArt.id,
              updatedAt: new Date().toISOString()
            };
            localStorage.setItem('lanka_live_breaking_event', JSON.stringify(mockEvent));
            window.lankaLive.renderMajorBreakingHero();
            window.lankaLive.renderBottomTicker();
            window.scrollTo(0, 0);
            return 'Major preview active';
          })()`
        });
        await new Promise(r => setTimeout(r, 900));
        const shot1 = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(majorOut, Buffer.from(shot1.data, 'base64'));
        console.log('Saved major breaking screenshot:', majorOut);

        // Preview 2: Regular article marked isBreaking: true (Flash Bar + Breaking Hero + Breaking Top Story)
        await call('Runtime.evaluate', {
          expression: `(() => {
            localStorage.removeItem('lanka_live_breaking_event');
            window.lankaLive.articles[0].isBreaking = true;
            window.lankaLive.articles[1].isBreaking = true;
            window.lankaLive.heroIndex = 0;
            window.lankaLive.renderMajorBreakingHero();
            window.lankaLive.renderCinematicHero();
            window.lankaLive.renderBottomTicker();
            window.scrollTo(0, 0);
            return 'Flash preview active';
          })()`
        });
        await new Promise(r => setTimeout(r, 900));
        const shot2 = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(flashOut, Buffer.from(shot2.data, 'base64'));
        console.log('Saved flash breaking screenshot:', flashOut);

        ws.close();
        chromeProc.kill();
        process.exit(0);
      } catch (err) {
        console.error('Error:', err);
        chromeProc.kill();
        process.exit(1);
      }
    };
  } catch (err) {
    console.error('Connect error:', err);
    chromeProc.kill();
    process.exit(1);
  }
}, 2000);
