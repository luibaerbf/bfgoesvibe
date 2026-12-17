import { randomUUID } from 'node:crypto';
import { link, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const publicDirectory = fileURLToPath(new URL('./public/', import.meta.url));
const port = Number(process.env.PORT ?? 3000);
const storage = process.env.APPLICATIONS_DIR ? path.resolve(process.env.APPLICATIONS_DIR) : null;

if (storage && (storage === publicDirectory.slice(0, -1) || storage.startsWith(publicDirectory))) {
  throw new Error('APPLICATIONS_DIR must be outside public/.');
}
if (storage) await mkdir(storage, { recursive: true, mode: 0o700 });

const routes = new Map([
  ['/', 'index.html'],
  ['/ambassadors', 'ambassadors.html'],
  ['/ambassadors/', 'ambassadors.html'],
  ['/styles.css', 'styles.css'],
  ['/application.js', 'application.js']
]);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};
const fieldLimits = {
  firstName: 80, lastName: 80, email: 254, location: 120, sport: 120,
  level: 50, club: 160, social: 500, additionalSocial: 500, followers: 30,
  motivation: 2000, ideas: 2000
};
const requiredFields = ['firstName', 'lastName', 'email', 'location', 'sport', 'level', 'followers', 'motivation'];
const levels = new Set([
  'Freizeit- / Breitensport', 'Ambitionierter Amateursport', 'Leistungs- / Profisport', 'Coaching / Training', 'Sonstiges'
]);
const noPublicProfile = 'no-public-profile';
const followerRanges = new Set([
  noPublicProfile,
  'Unter 1.000', '1.000–4.999', '5.000–9.999', '10.000–24.999', '25.000–49.999', '50.000–99.999', '100.000 oder mehr'
]);
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

function webUrl(value) {
  const url = URL.parse(value);
  return url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
}

function readApplication(body) {
  if (!body || typeof body !== 'object' || body.privacy !== 'on') return null;

  const fields = {};
  for (const [name, max] of Object.entries(fieldLimits)) {
    const value = body[name] ?? '';
    if (typeof value !== 'string' || value.length > max) return null;
    fields[name] = value.trim();
  }

  if (requiredFields.some((name) => fields[name] === '')) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return null;
  if (!levels.has(fields.level) || !followerRanges.has(fields.followers)) return null;
  if (fields.followers !== noPublicProfile && !fields.social) return null;
  if (fields.social && !webUrl(fields.social)) return null;
  if (fields.additionalSocial && !webUrl(fields.additionalSocial)) return null;

  return { ...fields, privacy: true };
}

async function storeApplication(id, application) {
  const temp = path.join(storage, '.' + randomUUID() + '.tmp');
  const destination = path.join(storage, id + '.json');
  const content = JSON.stringify({ receivedAt: new Date().toISOString(), application }, null, 2) + '\n';

  try {
    await writeFile(temp, content, { mode: 0o600, flag: 'wx' });
    await link(temp, destination);
    return true;
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const previous = JSON.parse(await readFile(destination, 'utf8'));
    return JSON.stringify(previous.application) === JSON.stringify(application);
  } finally {
    await rm(temp, { force: true });
  }
}

async function handleSubmission(req, res) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    return json(res, 415, { message: 'Das Formularformat wird nicht unterstützt.' });
  }

  const maxBytes = 24 * 1024;
  let length = 0;
  const chunks = [];
  for await (const chunk of req) {
    length += chunk.length;
    if (length <= maxBytes) chunks.push(chunk);
    else {
      json(res, 413, { message: 'Die Bewerbung ist zu lang.' });
      return;
    }
  }

  let body;
  try {
    body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return json(res, 400, { message: 'Die Formulardaten konnten nicht gelesen werden.' });
  }

  const application = readApplication(body);
  if (!application) {
    return json(res, 422, {
      message: 'Bitte prüfe deine Pflichtfelder, die E-Mail-Adresse und die Links zu deinen Profilen.'
    });
  }

  if (storage) {
    const id = typeof body.requestId === 'string' && uuidPattern.test(body.requestId) ? body.requestId.toLowerCase() : randomUUID();
    if (!(await storeApplication(id, application))) {
      return json(res, 409, { message: 'Bitte lade das Formular neu und sende die Bewerbung erneut.' });
    }
  }
  return json(res, storage ? 201 : 200, { demo: !storage });
}

const server = createServer({ requestTimeout: 30_000 }, async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'");

  const url = URL.parse(req.url, 'http://localhost');
  const pathname = url?.pathname;

  try {
    if (req.method === 'POST' && pathname === '/api/applications') {
      return await handleSubmission(req, res);
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      return json(res, 405, { message: 'Diese Methode wird nicht unterstützt.' });
    }
    if (pathname === '/api/application-config') {
      return json(res, 200, { demo: !storage });
    }

    const asset = pathname && /^\/assets\/[a-z0-9-]+\.(?:webp|svg|woff2)$/.test(pathname);
    const file = routes.get(pathname) ?? (asset ? pathname.slice(1) : null);
    if (!file) return json(res, 404, { message: 'Diese Seite wurde nicht gefunden.' });

    const content = await readFile(path.join(publicDirectory, file));
    res.writeHead(200, {
      'Content-Type': mimeTypes[path.extname(file)],
      'Content-Length': content.length,
      'Cache-Control': asset ? 'public, max-age=3600' : 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch (error) {
    if (error.code === 'ENOENT') return json(res, 404, { message: 'Diese Seite wurde nicht gefunden.' });
    console.error('Request failed:', error.code ?? error.name);
    if (!res.headersSent) json(res, 500, { message: 'Die Anfrage ist fehlgeschlagen. Bitte versuche es erneut.' });
  }
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Bauerfeind Sports läuft auf Port ${port} (${storage ? 'Bewerbungsannahme' : 'Vorschaumodus'}).`);
});
