const jwt = require('jsonwebtoken')
const { getPool } = require('./_db')

module.exports = async function verifyAuth(req) {
  const header = req.headers['authorization'] || ''
  const cookie = req.headers['cookie'] || ''

  let token = null
  if (header.startsWith('Bearer ')) {
    token = header.slice(7)
  } else {
    const match = cookie.match(/access_token=([^;]+)/)
    if (match) token = match[1]
  }

  if (!token) throw Object.assign(new Error('Authentication required'), { status: 401 })

  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch (e) {
    const err = new Error(e.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token')
    err.status = 401
    throw err
  }

  const pool = getPool()
  const res  = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [decoded.userId])
  if (!res.rows.length) throw Object.assign(new Error('User not found'), { status: 401 })

  return res.rows[0]
}
