const bcrypt  = require('bcryptjs')
const jwt     = require('jsonwebtoken')
const { db }  = require('../_db')
const setCors = require('../_cors')

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { name, email, password } = req.body || {}

  if (!name || name.trim().length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters' })
  if (!email || !email.includes('@'))   return res.status(400).json({ error: 'Enter a valid email address' })
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })

  try {
    const pool = await db()
    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase().trim()])
    if (existing.rows.length) return res.status(409).json({ error: 'This email is already registered. Please login instead.' })

    const hash   = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 12)
    const result = await pool.query(
      'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id, name, email',
      [name.trim(), email.toLowerCase().trim(), hash]
    )
    const user  = result.rows[0]
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.setHeader('Set-Cookie', `access_token=${token}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=604800`)
    res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email } })
  } catch (err) {
    console.error('Register error:', err.message)
    res.status(500).json({ error: `Registration failed: ${err.message}` })
  }
}
