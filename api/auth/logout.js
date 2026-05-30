const setCors = require('../_cors')
module.exports = function handler(req, res) {
  if (setCors(req, res)) return
  res.setHeader('Set-Cookie', 'access_token=; Path=/; HttpOnly; Max-Age=0')
  res.json({ message: 'Logged out' })
}
