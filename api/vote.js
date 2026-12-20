const {
  sendJson,
  readJson,
  validDeviceId,
  validateSelections,
  checkRateLimit,
  getBallot,
  submitBallot
} = require('./_lib/vote');

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, 'http://localhost');
      const deviceId = url.searchParams.get('deviceId') || '';
      if (!validDeviceId(deviceId)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid device ID.' });
      }
      const ballot = await getBallot(deviceId);
      return sendJson(res, 200, { ok: true, submitted: !!ballot, ballot });
    }

    if (req.method === 'POST') {
      const body = await readJson(req);
      if (!validDeviceId(body.deviceId)) {
        return sendJson(res, 400, { ok: false, error: 'Invalid device ID.' });
      }
      const checked = validateSelections(body.selections);
      if (checked.error) return sendJson(res, 400, { ok: false, error: checked.error });
      await checkRateLimit(req);
      const result = await submitBallot(body.deviceId, checked.selections);
      return sendJson(res, result.created ? 201 : 409, {
        ok: true,
        alreadySubmitted: !result.created,
        ballot: result.ballot
      });
    }

    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
  } catch (err) {
    return sendJson(res, err.status || 500, {
      ok: false,
      error: err.code === 'BACKEND_NOT_CONFIGURED'
        ? 'Voting backend is not configured yet.'
        : (err.status ? err.message : 'Could not process your ballot.')
    });
  }
};
