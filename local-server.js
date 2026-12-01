const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT_DIR = path.join(__dirname, 'public');
const DEFAULT_PORT = Number(process.env.PORT) || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function handleProxy(req, res, parsedUrl) {
  const targetRaw = parsedUrl.searchParams.get('url');
  if (!targetRaw) {
    sendJson(res, 400, { error: 'Parameter ?url= wajib diisi.' });
    return;
  }

  let targetUrl;
  try {
    targetUrl = new URL(targetRaw);
  } catch {
    sendJson(res, 400, { error: 'URL kamera IP tidak valid.' });
    return;
  }

  if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
    sendJson(res, 400, { error: 'Hanya mendukung protokol http:// atau https://' });
    return;
  }

  const client = targetUrl.protocol === 'https:' ? https : http;
  const proxyReq = client.request(
    targetUrl,
    {
      method: 'GET',
      timeout: 10000,
      headers: {
        'User-Agent': 'HandGestureFX-Proxy/1.0',
      },
    },
    (proxyRes) => {
      const headers = {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      };
      if (proxyRes.headers['content-type']) {
        headers['Content-Type'] = proxyRes.headers['content-type'];
      }
      if (proxyRes.headers['content-length']) {
        headers['Content-Length'] = proxyRes.headers['content-length'];
      }
      res.writeHead(proxyRes.statusCode || 200, headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('timeout', () => {
    proxyReq.destroy(new Error('Timeout menghubungi kamera IP'));
  });

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      sendJson(res, 502, {
        error: 'Gagal terhubung ke kamera IP',
        detail: err.message,
      });
    } else {
      res.end();
    }
  });

  req.on('close', () => {
    proxyReq.destroy();
  });

  proxyReq.end();
}

function handleStatic(req, res, parsedUrl) {
  let reqPath = decodeURIComponent(parsedUrl.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(ROOT_DIR, safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (err || !stats.isFile()) {
      sendJson(res, 404, { error: 'File tidak ditemukan' });
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

function createServer() {
  return http.createServer((req, res) => {
    const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (parsedUrl.pathname === '/proxy') {
      handleProxy(req, res, parsedUrl);
      return;
    }
    if (parsedUrl.pathname === '/health') {
      sendJson(res, 200, { ok: true });
      return;
    }
    handleStatic(req, res, parsedUrl);
  });
}

function startServer(port) {
  const server = createServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`HandGestureFX berjalan di http://localhost:${port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      startServer(port + 1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}

startServer(DEFAULT_PORT);
