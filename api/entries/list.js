const verifyAuth = require('../_auth')
const setCors    = require('../_cors')
const { db }     = require('../_db')

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const user = await verifyAuth(req)
    const { month, year, limit = 100 } = req.query
    const pool = await db()
    let q, p

    if (month) {
      q = `SELECT * FROM entries WHERE user_id=$1 AND DATE_TRUNC('month',entry_date)=DATE_TRUNC('month',$2::date) ORDER BY entry_date DESC`
      p = [user.id, month+'-01']
    } else if (year) {
      q = `SELECT * FROM entries WHERE user_id=$1 AND EXTRACT(YEAR FROM entry_date)=$2 ORDER BY entry_date DESC`
      p = [user.id, parseInt(year)]
    } else {
      q = `SELECT * FROM entries WHERE user_id=$1 ORDER BY entry_date DESC LIMIT $2`
      p = [user.id, parseInt(limit)]
    }

    const result = await pool.query(q, p)
    res.json({ entries: result.rows.map(r=>({
      id:r.id, date:String(r.entry_date).slice(0,10),
      income:Number(r.income), expenses:r.expenses||{},
      note:r.note||'', corrected:r.corrected||false
    }))})
  } catch (err) {
    res.status(err.status||500).json({ error: err.message })
  }
}
