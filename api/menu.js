const { getJson } = require('./_lib');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const s = await getJson('state.json', { edits: {}, added: [], offers: [] });
    res.status(200).json(s);
  } catch (e) { res.status(200).json({ edits: {}, added: [], offers: [], error: true }); }
};
