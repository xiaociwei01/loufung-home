const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const STARTED_AT = Date.now();
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg' };

http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  if (req.url === '/api/config' && req.method === 'GET') {
    let cfg = { notice: '欢迎回来', about: '旧手机何必吃灰<br>也可以是你的小型服务器', cards: [] };
    try { cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site-config.json'), 'utf8')); } catch(e) {}
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify(cfg));
  }

  if (req.url === '/api/admin/config' && req.method === 'POST') {
    if (req.headers['authorization'] !== 'Bearer loufung-admin-secret') { res.writeHead(403); return res.end('Forbidden'); }
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        fs.writeFileSync(path.join(ROOT, 'site-config.json'), JSON.stringify(JSON.parse(body), null, 2));
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('{"success":true}');
      } catch(e) { res.writeHead(500); res.end(e.message); }
    });
    return;
  }

  if (req.url === '/api/uptime') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ startedAt: STARTED_AT })); }

  let urlPath = req.url.split('?')[0];
  var host = (req.headers.host || '').toLowerCase();
  
  // 👇 钢琴分流核心逻辑
  if (host.indexOf('piano.loufung.cn') === 0) {
    if (urlPath === '/' || urlPath === '') urlPath = '/piano.html';
  } else {
    if (urlPath === '/') urlPath = '/index.html';
  }
  
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const filePath = path.join(ROOT, urlPath);
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(PORT, '0.0.0.0', () => console.log('home on :' + PORT));
