const { sendJson, getResults, isAdmin } = require('./_lib/vote');

module.exports = async (req, res) => {
  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    }
    const admin = isAdmin(req);
    if (!admin.configured) {
      return sendJson(res, 503, {
        ok: false,
        error: 'Admin results are not configured yet. Set ADMIN_PASSWORD in Vercel.'
      });
    }
    if (!admin.ok) {
      return sendJson(res, 401, { ok: false, error: 'Admin password required.' });
    }
    const results = await getResults();
    return sendJson(res, 200, { ok: true, results });
  } catch (err) {
    return sendJson(res, err.status || 500, {
      ok: false,
      error: err.code === 'BACKEND_NOT_CONFIGURED'
        ? 'Voting backend is not configured yet.'
        : (err.status ? err.message : 'Could not load voting results.')
    });
  }
};
