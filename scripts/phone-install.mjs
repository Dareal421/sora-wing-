import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const port = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function getLocalIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

// Always build the latest standalone offline file + PWA bundle first
console.log('Building Sora Wing (PWA + offline download)...');
execSync('npm run build', { stdio: 'inherit', cwd: root });

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);

  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '0.0.0.0', () => {
  const ip = getLocalIp();
  const baseUrl = `http://${ip}:${port}`;
  console.log('\n========================================');
  console.log('  Sora Wing is ready for your phone!');
  console.log('========================================');
  console.log(`  App URL:      ${baseUrl}`);
  console.log(`  Offline File: ${baseUrl}/sora-wing.html`);
  console.log('');
  console.log('  Make sure your phone is on the same Wi-Fi,');
  console.log('  then open the App URL above in:');
  console.log('   - iPhone (Safari):  Share -> Add to Home Screen');
  console.log('   - Android (Chrome): Menu (:) -> Install app');
  console.log('   (Note: Android native install prompts require');
  console.log('    HTTPS, so for the full PWA icon prompt use');
  console.log('    the published HTTPS link.)');
  console.log('');
  console.log('  Press Ctrl+C to stop.');
  console.log('========================================\n');
});
