import fs from 'fs';
import readline from 'readline';

const rl = readline.createInterface({
  input: fs.createReadStream('C:/Users/livem/.gemini/antigravity/brain/8186e496-1116-40a9-87ee-c5e59f0a5a2b/.system_generated/logs/transcript.jsonl')
});

const userInputs = [];
rl.on('line', (line) => {
  if (line.includes('"type":"USER_INPUT"')) {
    try {
      const obj = JSON.parse(line);
      userInputs.push({ index: obj.step_index, content: obj.content, media: obj.media });
    } catch(e) {}
  }
});

rl.on('close', () => {
  console.log(JSON.stringify(userInputs.slice(-5), null, 2));
});
