const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MAX_BYTES = Number(process.env.MAX_DOWNLOAD_MB || 500) * 1024 * 1024;
const TIMEOUT_MS = Number(process.env.DOWNLOAD_TIMEOUT_SECONDS || 900) * 1000;
const TEMP_DIR = '/tmp/clipdrop';
const downloads = new Map();
const PLATFORM_HOSTS = new Map([
  ['facebook', ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com', 'fb.watch']],
  ['tiktok', ['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'vm.tiktok.com', 'vt.tiktok.com']],
  ['instagram', ['instagram.com', 'www.instagram.com', 'm.instagram.com']]
]);
const UNSUPPORTED_URL_MESSAGE = 'Only Facebook, TikTok, and Instagram video links are allowed. Other sites, including adult and pornographic sites, are blocked.';
const PLATFORM_LABEL = {
  facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram'
};

function logEvent(level, event, fields = {}) {
  const entry = JSON.stringify({ time: new Date().toISOString(), event, ...fields });
  console[level](entry);
}

fs.mkdirSync(TEMP_DIR, { recursive: true });
app.disable('x-powered-by');
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => logEvent('log', 'http_request', {
    method: req.method,
    path: req.path,
    status: res.statusCode,
    durationMs: Date.now() - startedAt
  }));
  next();
});
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'", 'https://unpkg.com'],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'],
  connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"]
} } }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

const downloadLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10,
  standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (req, res) => {
    logEvent('warn', 'download_rate_limited', { method: req.method, path: req.path });
    res.status(200).send('<div class="notice error" role="alert">Too many requests. Please wait a few minutes and try again.</div>');
  }
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function supportedUrl(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  try {
    const url = new URL(raw.trim());
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
    const platform = [...PLATFORM_HOSTS].find(([, hosts]) => hosts.includes(hostname))?.[0];
    if (!platform) return null;
    return { url: url.toString(), platform };
  } catch { return null; }
}

function runYtDlp(url, outputBase) {
  return new Promise((resolve, reject) => {
    const args = ['--no-playlist', '--no-warnings', '--no-progress', '--restrict-filenames',
      '--max-filesize', `${Number(process.env.MAX_DOWNLOAD_MB || 500)}M`,
      '-o', `${outputBase}.%(ext)s`, url];
    if (process.env.YTDLP_COOKIES_FILE) {
      args.splice(-1, 0, '--cookies', process.env.YTDLP_COOKIES_FILE);
    }
    if (process.env.YTDLP_USER_AGENT) {
      args.splice(-1, 0, '--user-agent', process.env.YTDLP_USER_AGENT);
    }
    const child = spawn('yt-dlp', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    const timer = setTimeout(() => child.kill('SIGKILL'), TIMEOUT_MS);
    child.stderr.on('data', (chunk) => { stderr = (stderr + chunk.toString()).slice(-5000); });
    child.on('error', (err) => { clearTimeout(timer); reject(err); });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(signal === 'SIGKILL' ? 'Download timed out.' : stderr || 'The platform could not provide this video.'));
      const file = fs.readdirSync(TEMP_DIR).find((name) => name.startsWith(path.basename(outputBase)));
      if (!file) return reject(new Error('No downloadable video was returned.'));
      resolve(path.join(TEMP_DIR, file));
    });
  });
}

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.post('/download', downloadLimiter, async (req, res) => {
  const parsed = supportedUrl(req.body.url);
  if (!parsed) {
    logEvent('warn', 'download_rejected', { reason: 'unsupported_url' });
    return res.status(200).send(`<div class="notice error" role="alert">${escapeHtml(UNSUPPORTED_URL_MESSAGE)}</div>`);
  }
  const id = crypto.randomBytes(18).toString('hex');
  const outputBase = path.join(TEMP_DIR, id);
  const startedAt = Date.now();
  logEvent('log', 'download_started', { id, platform: parsed.platform });
  try {
    const file = await runYtDlp(parsed.url, outputBase);
    const stat = fs.statSync(file);
    if (stat.size > MAX_BYTES) { fs.rmSync(file, { force: true }); throw new Error(`This video exceeds the ${process.env.MAX_DOWNLOAD_MB || 500} MB limit.`); }
    downloads.set(id, { file, created: Date.now(), platform: parsed.platform });
    const filename = path.basename(file).replace(/\.[^.]+$/, '').replace(/_/g, ' ').slice(0, 90) || 'video';
    logEvent('log', 'download_succeeded', {
      id, platform: parsed.platform, bytes: stat.size, durationMs: Date.now() - startedAt
    });
    return res.send(`<div class="notice success" role="status"><span class="success-icon">✓</span><div><strong>Your video is ready</strong><p>${escapeHtml(PLATFORM_LABEL[parsed.platform])} · ${Math.max(1, Math.round(stat.size / 1024 / 1024))} MB</p><a class="download-link" href="/files/${id}">Download ${escapeHtml(filename)} <span aria-hidden="true">↓</span></a></div></div>`);
  } catch (error) {
    for (const name of fs.readdirSync(TEMP_DIR).filter((entry) => entry.startsWith(id))) fs.rmSync(path.join(TEMP_DIR, name), { force: true });
    const raw = error.message || 'Download failed.';
    const safeError = raw.replace(/https?:\/\/\S+/g, '[url]');
    logEvent('error', 'download_failed', {
      id, platform: parsed.platform, durationMs: Date.now() - startedAt, error: safeError.slice(0, 4000)
    });
    const detail = parsed.platform === 'instagram' && /HTTP Error 429|Too Many Requests/i.test(raw) ?
      'Instagram is temporarily rate-limiting this server (HTTP 429). Wait before retrying. If it persists, solve any Instagram challenge from the same server IP, export fresh cookies, and configure YTDLP_COOKIES_FILE. A matching browser user agent can also help.' :
      raw.includes('timed out') ? 'The download took too long. Try a shorter video.' :
      raw.includes('exceeds') ? raw : raw.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((line) => line.trim()).filter(Boolean).slice(-3).join(' ').slice(0, 500) || 'No details were returned by yt-dlp.';
    return res.status(200).send(`<div class="notice error" role="alert"><strong>Could not download this video.</strong><p>${escapeHtml(detail)}</p><span class="error-reference">Error reference: ${id}</span></div>`);
  }
});

app.get('/files/:id', (req, res) => {
  const item = downloads.get(req.params.id);
  if (!item || Date.now() - item.created > 30 * 60 * 1000 || !fs.existsSync(item.file)) {
    downloads.delete(req.params.id);
    return res.status(404).send('This download has expired. Please submit the link again.');
  }
  res.download(item.file, path.basename(item.file), (err) => {
    downloads.delete(req.params.id);
    fs.rm(item.file, { force: true }, () => {});
    if (err && !res.headersSent) res.status(500).end('Unable to send the video.');
  });
});

setInterval(() => {
  for (const [id, item] of downloads) if (Date.now() - item.created > 30 * 60 * 1000) {
    downloads.delete(id); fs.rm(item.file, { force: true }, () => {});
  }
}, 5 * 60 * 1000).unref();

app.listen(PORT, '0.0.0.0', () => console.log(`FetchVid listening on port ${PORT}`));
