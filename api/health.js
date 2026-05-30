const setCors = require('./_cors')
module.exports = function handler(req, res) {
  if (setCors(req, res)) return
  res.json({ status: 'ok', time: new Date().toISOString(), service: 'coincoach-api' })
}
