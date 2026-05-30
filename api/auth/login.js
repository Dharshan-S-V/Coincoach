const bcrypt  = require('bcryptjs')
const jwt     = require('jsonwebtoken')
const { db }  = require('../_db')
const setCors = require('../_cors')

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const { email, password } = req.body || {}
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' })

  try {
    const pool   = await db()
    const result = await pool.query('SELECT id, name, email, password FROM users WHERE email = $1', [email.toLowerCase().trim()])
    if (!result.rows.length) return res.status(401).json({ error: 'No account found with this email. Please register first.' })

    const user  = result.rows[0]
    const match = await bcrypt.compare(password, user.password)
    if (!match) return res.status(401).json({ error: 'Incorrect password. Please try again.' })

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.setHeader('Set-Cookie', `access_token=${token}; Path=/; HttpOnly; SameSite=None; Secure; Max-Age=604800`)
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } })
  } catch (err) {
    console.error('Login error:', err.message)
    res.status(500).json({ error: `Login failed: ${err.message}` })
  }
}
