const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const types = {
  'index.html': 'text/html; charset=utf-8', 'styles.css': 'text/css; charset=utf-8',
  'core.js': 'text/javascript; charset=utf-8', 'app.js': 'text/javascript; charset=utf-8',
  'sw.js': 'text/javascript; charset=utf-8', 'manifest.webmanifest': 'application/manifest+json',
  'icon.svg': 'image/svg+xml', 'icon-192.png': 'image/png', 'icon-512.png': 'image/png'
};
const server = http.createServer((request, response) => {
  const name = new URL(request.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (request.method !== 'GET' || !Object.hasOwn(types, name)) {
    response.writeHead(404).end('Not found');
    return;
  }
  fs.readFile(path.join(__dirname, name), (error, content) => {
    if (error) { response.writeHead(500).end('File unavailable'); return; }
    response.writeHead(200, { 'Content-Type': types[name], 'X-Content-Type-Options': 'nosniff' });
    response.end(content);
  });
});
const port = Number(process.env.PORT || 3000);
server.listen(port, '0.0.0.0', () => console.log('CargaTrack em http://localhost:' + port));
