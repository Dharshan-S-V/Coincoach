/**
 * Vercel catch-all API router
 * Maps /api/auth/register → api/auth/register.js etc.
 */
const setCors = require('./_cors')

const routes = {
  'POST /auth/register':   require('./auth/register'),
  'POST /auth/login':      require('./auth/login'),
  'POST /auth/logout':     require('./auth/logout'),
  'GET  /auth/me':         require('./auth/me'),
  'POST /entries/save':    require('./entries/save'),
  'GET  /entries/list':    require('./entries/list'),
  'GET  /entries/summary': require('./entries/summary'),
  'POST /chat/send':       require('./chat/send'),
  'GET  /health':          require('./health'),
}

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return

  // Parse slug from URL
  const url    = req.url.replace(/^\/api/, '').split('?')[0]
  const method = req.method.toUpperCase()
  const key    = `${method} ${url}`
  const keyGet = `GET  ${url}`

  const fn = routes[key] || routes[keyGet]
  if (fn) return fn(req, res)

  res.status(404).json({ error: `Route not found: ${method} ${url}` })
}
