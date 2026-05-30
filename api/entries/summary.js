const verifyAuth = require('../_auth')
const setCors    = require('../_cors')
const { db }     = require('../_db')

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const user  = await verifyAuth(req)
    const today = new Date().toISOString().slice(0,10)
    const pool  = await db()

    // Today
    const todayRes = await pool.query(
      `SELECT income, expenses FROM entries WHERE user_id=$1 AND entry_date=$2`,
      [user.id, today])

    // This month
    const monthRes = await pool.query(
      `SELECT COALESCE(SUM(income),0) as inc,
              COALESCE(SUM((SELECT SUM(v::numeric) FROM jsonb_each_text(expenses) t(k,v))),0) as spent,
              COUNT(*) as cnt
       FROM entries WHERE user_id=$1 AND DATE_TRUNC('month',entry_date)=DATE_TRUNC('month',NOW())`,
      [user.id])

    // Month expense breakdown
    const expRes = await pool.query(
      `SELECT key, SUM(value::numeric) as total
       FROM entries, jsonb_each_text(expenses)
       WHERE user_id=$1 AND DATE_TRUNC('month',entry_date)=DATE_TRUNC('month',NOW())
       GROUP BY key ORDER BY total DESC`,
      [user.id])

    // This year
    const yearRes = await pool.query(
      `SELECT COALESCE(SUM(income),0) as inc,
              COALESCE(SUM((SELECT SUM(v::numeric) FROM jsonb_each_text(expenses) t(k,v))),0) as spent,
              COUNT(*) as cnt
       FROM entries WHERE user_id=$1 AND EXTRACT(YEAR FROM entry_date)=EXTRACT(YEAR FROM NOW())`,
      [user.id])

    const tod = todayRes.rows[0]||{}
    const todInc  = Number(tod.income||0)
    const todSpent= Object.values(tod.expenses||{}).reduce((a,b)=>a+Number(b),0)

    const mon = monthRes.rows[0]||{}
    const monInc  = Number(mon.inc||0)
    const monSpent= Number(mon.spent||0)
    const monExpMap = {}
    expRes.rows.forEach(r=>{ monExpMap[r.key]=Number(r.total) })

    const yr = yearRes.rows[0]||{}
    const yrInc   = Number(yr.inc||0)
    const yrSpent = Number(yr.spent||0)

    res.json({
      today: {
        date:today, totalIncome:todInc, totalExpenses:todSpent,
        balance:todInc-todSpent, expenses:tod.expenses||{}, entryCount:todayRes.rows.length
      },
      thisMonth: {
        key:today.slice(0,7), totalIncome:monInc, totalExpenses:monSpent,
        balance:monInc-monSpent, expenses:monExpMap, entryCount:Number(mon.cnt||0),
        savingsRate:monInc>0?+((monInc-monSpent)/monInc*100).toFixed(1):0
      },
      thisYear: {
        key:today.slice(0,4), totalIncome:yrInc, totalExpenses:yrSpent,
        balance:yrInc-yrSpent, entryCount:Number(yr.cnt||0),
        savingsRate:yrInc>0?+((yrInc-yrSpent)/yrInc*100).toFixed(1):0
      }
    })
  } catch (err) {
    console.error('Summary error:', err.message)
    res.status(err.status||500).json({ error: err.message })
  }
}
