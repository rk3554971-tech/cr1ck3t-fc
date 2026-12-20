const crypto = require('crypto');

const CATEGORIES = [
  { id: 'batter', title: 'Best Batter', names: ['Ajay', 'Pushkar', 'Sahil', 'Ishant', 'Ankur', 'Harsh Thakur', 'Mayank', 'Prince', 'Chintu', 'Pulkit', 'Sanju', 'Paras Kumar'] },
  { id: 'bowler', title: 'Best Bowler', names: ['Pushkar', 'Ishant', 'Sahil', 'Ankur', 'Aryan', 'Harsh Thakur', 'Mayank', 'Prince', 'Sanju', 'Rahul Sukha', 'Nitish', 'Pulkit'] },
  { id: 'fielder', title: 'Best Fielder', names: ['Sanju', 'Sameer', 'Pulkit', 'Nitish', 'Karambeer', 'Kamal', 'Chintu', 'Tony', 'Ritik', 'Rahul Sukha', 'Rahul', 'Prince', 'Mayank', 'Harsh Thakur', 'Aryan', 'Ankur', 'Ishant', 'Sahil', 'Pushkar', 'Paras Kumar', 'Aryan Dhankhar', 'Ajay'] },
  { id: 'emerging', title: 'Emerging Player', names: ['Pulkit', 'Sanju', 'Chintu', 'Ajay', 'Ritik'] },
  { id: 'allrounder', title: 'Best All-Rounder', names: ['Ankur', 'Harsh Thakur', 'Chintu', 'Ishant', 'Pushkar', 'Mayank', 'Sahil', 'Sanju', 'Pulkit'] },
  { id: 'hardest', title: 'Hardest to Launch', names: ['Pulkit', 'Nitish', 'Mayank', 'Prince', 'Sanju'] },
  { id: 'trusted', title: 'Trusted Player', names: ['Paras Kumar', 'Ishant', 'Prince', 'Harsh Thakur', 'Chintu', 'Mayank', 'Sanju', 'Pulkit', 'Ankur', 'Aryan', 'Nitish', 'Pushkar'] }
];

function backendError(message, status, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

function supabaseConfig() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url: url.replace(/\/+$/, ''), key };
}

async function supabaseRequest(path, options = {}) {
  const config = supabaseConfig();
  if (!config) throw backendError('Voting backend is not configured yet.', 503, 'BACKEND_NOT_CONFIGURED');
  const response = await fetch(config.url + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: config.key,
      Authorization: 'Bearer ' + config.key,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) {}
  return { response, data };
}

function ensureOk(result) {
  if (result.response.ok) return result.data;
  const code = result.data && result.data.code;
  if (result.response.status === 404 || code === 'PGRST205' || code === 'PGRST202' || code === '42P01' || code === '42883') {
    throw backendError('Voting backend is not configured yet.', 503, 'BACKEND_NOT_CONFIGURED');
  }
  throw backendError('Voting database request failed.', 502, 'DATABASE_ERROR');
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readJson(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') {
    try { return Promise.resolve(JSON.parse(req.body || '{}')); }
    catch (e) { return Promise.reject(backendError('Invalid JSON.', 400, 'INVALID_JSON')); }
  }
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
      if (data.length > 16384) {
        reject(backendError('Payload too large.', 413, 'PAYLOAD_TOO_LARGE'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); }
      catch (e) { reject(backendError('Invalid JSON.', 400, 'INVALID_JSON')); }
    });
    req.on('error', reject);
  });
}

function validDeviceId(deviceId) {
  return typeof deviceId === 'string' && /^[A-Za-z0-9_-]{16,80}$/.test(deviceId);
}

function deviceHash(deviceId) {
  return crypto.createHash('sha256').update(deviceId).digest('hex');
}

function validateSelections(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return { error: 'Selections are required.' };
  const known = new Set(CATEGORIES.map(cat => cat.id));
  for (const key of Object.keys(input)) {
    if (!known.has(key)) return { error: 'Unknown voting category: ' + key };
  }
  const selections = {};
  for (const cat of CATEGORIES) {
    const picks = input[cat.id];
    if (!Array.isArray(picks) || picks.length !== 2) return { error: 'Pick exactly 2 players in ' + cat.title + '.' };
    if (new Set(picks).size !== 2) return { error: 'Picks must be two different players in ' + cat.title + '.' };
    for (const name of picks) {
      if (!cat.names.includes(name)) return { error: name + ' is not a contender in ' + cat.title + '.' };
    }
    selections[cat.id] = picks.slice();
  }
  return { selections };
}

async function checkRateLimit(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || (req.socket && req.socket.remoteAddress) || 'unknown';
  const hash = crypto.createHash('sha256').update(ip).digest('hex');
  const result = await supabaseRequest('rpc/awards_vote_rate_limit', {
    method: 'POST',
    body: JSON.stringify({ p_ip_hash: hash })
  });
  const count = Number(ensureOk(result));
  if (count > 100) throw backendError('Too many voting attempts. Please try again later.', 429, 'RATE_LIMITED');
}

function mapBallot(row) {
  return { ballotId: row.ballot_id, submittedAt: row.submitted_at, selections: row.selections };
}

async function getBallot(deviceId) {
  const path = 'awards_ballots?device_hash=eq.' + encodeURIComponent(deviceHash(deviceId)) + '&select=ballot_id,selections,submitted_at&limit=1';
  const rows = ensureOk(await supabaseRequest(path));
  return rows && rows[0] ? mapBallot(rows[0]) : null;
}

async function submitBallot(deviceId, selections) {
  const ballotId = 'CF26-' + crypto.randomBytes(4).toString('hex').toUpperCase();
  const result = await supabaseRequest('awards_ballots', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ device_hash: deviceHash(deviceId), ballot_id: ballotId, selections })
  });
  if (result.response.status === 409) {
    const existing = await getBallot(deviceId);
    if (existing) return { created: false, ballot: existing };
  }
  const rows = ensureOk(result);
  return { created: true, ballot: mapBallot(rows[0]) };
}

async function getResults() {
  const result = await supabaseRequest('rpc/awards_vote_results', {
    method: 'POST',
    body: '{}'
  });
  const data = ensureOk(result) || {};
  const counts = data.counts || {};
  const totalBallots = Number(data.totalBallots) || 0;
  return {
    totalBallots,
    updatedAt: new Date().toISOString(),
    categories: CATEGORIES.map(cat => ({
      id: cat.id,
      title: cat.title,
      totalVotes: totalBallots * 2,
      contenders: cat.names
        .map((name, index) => ({ name, index, count: Number(counts[cat.id + ':' + name]) || 0 }))
        .sort((a, b) => b.count - a.count || a.index - b.index)
        .map(({ name, count }) => ({ name, count }))
    }))
  };
}

function isAdmin(req) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return { configured: false, ok: false };
  const auth = String(req.headers.authorization || '');
  const provided = String(req.headers['x-admin-password'] || (auth.startsWith('Bearer ') ? auth.slice(7) : ''));
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  const providedHash = crypto.createHash('sha256').update(provided).digest();
  return { configured: true, ok: crypto.timingSafeEqual(expectedHash, providedHash) };
}

module.exports = {
  CATEGORIES,
  sendJson,
  readJson,
  validDeviceId,
  validateSelections,
  checkRateLimit,
  getBallot,
  submitBallot,
  getResults,
  isAdmin
};
