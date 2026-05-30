const verifyAuth = require('../_auth')
const setCors    = require('../_cors')
module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  try {
    const user = await verifyAuth(req)
    res.json({ user })
  } catch (err) {
    res.status(err.status || 401).json({ error: err.message })
  }
}
