/** Standard success envelope used by every endpoint. */
function ok(res, data, meta) {
  const payload = { success: true, data };
  if (meta !== undefined) payload.meta = meta;
  return res.status(200).json(payload);
}

module.exports = { ok };
