import https from 'https';

https.get('https://lankalive.lk/si/Search/get_data?id=Political%20News&&type=MTM=', {
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
  }
}, res => {
  console.log('Status:', res.statusCode);
  console.log('Headers:', res.headers);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Body len:', data.length, 'Body preview:', data.substring(0, 200)));
}).on('error', err => console.error(err));
