// Local preview. Run with node prototypes/seoul-station/tools/serve.js.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const base = '/seoul-station/';
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

function assetType(file) {
  if (!/^(?:(?:fonts|images)\/)?[\w.-]+$/.test(file)) return undefined;
  return contentTypes[path.extname(file)];
}

const clients = new Set();
const started = Date.now().toString(36);
let revision = 0;
let pendingChange;
const currentRevision = () => `${started}-${revision}`;
const revisionEvent = () => `data: ${currentRevision()}\n\n`;

function liveReload(pageRevision) {
  return `<script>
    (() => {
      const changes = new EventSource('${base}__changes');
      changes.onmessage = ({ data }) => {
        if (data === '${pageRevision}') return;
        changes.close();
        location.reload();
      };
      addEventListener('pagehide', () => changes.close(), { once: true });
    })();
  </script>`;
}

const server = http.createServer((request, response) => {
  const url = request.url.split('?')[0];
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  if (url === '/' || url === base.slice(0, -1)) {
    response.writeHead(302, { Location: base }).end();
    return;
  }
  if (url === `${base}__changes` && request.method === 'GET') {
    response.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    response.write(revisionEvent());
    clients.add(response);
    response.on('close', () => clients.delete(response));
    return;
  }

  const file = url === base ? 'index.html' : url.startsWith(base) ? url.slice(base.length) : '';
  const type = assetType(file);
  if (!type) {
    response.writeHead(404).end();
    return;
  }
  const pageRevision = currentRevision();
  fs.readFile(path.join(root, file), (error, contents) => {
    if (error) {
      response.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
      return;
    }
    const body = file === 'index.html'
      ? Buffer.from(contents.toString('utf8').replace('</body>', `${liveReload(pageRevision)}\n</body>`))
      : contents;
    response.writeHead(200, {
      'Content-Type': type,
      'Content-Length': body.length,
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
  });
});

server.listen(4173, '127.0.0.1', () => {
  const watcher = fs.watch(root, { recursive: true }, (_event, filename) => {
    if (filename && !assetType(filename.replaceAll('\\', '/'))) return;
    clearTimeout(pendingChange);
    pendingChange = setTimeout(() => {
      revision++;
      for (const client of clients) client.write(revisionEvent());
    }, 150);
  });
  server.on('close', () => {
    clearTimeout(pendingChange);
    watcher.close();
  });
  console.log(`http://127.0.0.1:4173${base}`);
});
