/**
 * Local development server only — not used by Vercel
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') })
const express = require('express')
const cors    = require('cors')

const app = express()
app.use(express.json({ limit: '40kb' }))
app.use(require('cookie-parser')())
app.use(cors({ origin: true, credentials: true }))

// Wire up all routes
app.post('/api/auth/register',    require('./auth/register'))
app.post('/api/auth/login',       require('./auth/login'))
app.post('/api/auth/logout',      require('./auth/logout'))
app.get( '/api/auth/me',          require('./auth/me'))
app.post('/api/entries/save',     require('./entries/save'))
app.get( '/api/entries/list',     require('./entries/list'))
app.get( '/api/entries/summary',  require('./entries/summary'))
app.post('/api/chat/send',        require('./chat/send'))
app.get( '/api/health',           require('./health'))

const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`✅ API dev server → http://localhost:${PORT}`))
