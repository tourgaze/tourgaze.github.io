/**
 * Zero-dependency static server for local testing of the TourGaze landing page.
 *   npm run serve        → http://localhost:5050
 *   PORT=8080 npm run serve
 * Serves ./site exactly as GitHub Pages will. No build step, no dependencies.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, 'site');
const PORT = process.env.PORT ? Number(process.env.PORT) : 5050;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt; charset=utf-8',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

const server = http.createServer((req, res) => {
  let urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath.endsWith('/')) urlPath += 'index.html';

  // resolve inside ROOT only (no path traversal)
  const filePath = path.join(ROOT, path.normalize(urlPath).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404</h1><p>Not found: ' + urlPath + '</p>');
      return;
    }
    const headers = {
      'Content-Type': TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Accept-Ranges': 'bytes',
    };
    // Browsers ask for parts of a file when you jump to another place in the video
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (range && Number(range[1]) < data.length) {
      const start = Number(range[1]);
      const end = Math.min(range[2] ? Number(range[2]) : Infinity, data.length - 1);
      headers['Content-Range'] = `bytes ${start}-${end}/${data.length}`;
      res.writeHead(206, headers).end(data.subarray(start, end + 1));
      return;
    }
    res.writeHead(200, headers).end(data);
  });
});

server.listen(PORT, () => {
  console.log('TourGaze landing → http://localhost:' + PORT + '  (serving ./site, Ctrl+C to stop)');
});
