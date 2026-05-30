const verifyAuth = require('../_auth')
const setCors    = require('../_cors')
const { db }     = require('../_db')

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  try {
    const user = await verifyAuth(req)
    const { date, income, expenses, note, action } = req.body || {}
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date))
      return res.status(400).json({ error: 'Valid date (YYYY-MM-DD) required' })

    const pool = await db()
    let result

    if (action === 'correct') {
      result = await pool.query(`
        INSERT INTO entries (user_id, entry_date, income, expenses, note, corrected, updated_at)
        VALUES ($1,$2,$3,$4,$5,true,NOW())
        ON CONFLICT (user_id, entry_date) DO UPDATE SET
          income=EXCLUDED.income, expenses=EXCLUDED.expenses,
          note=EXCLUDED.note, corrected=true, updated_at=NOW()
        RETURNING *`, [user.id, date, income||0, JSON.stringify(expenses||{}), note||''])
    } else {
      result = await pool.query(`
        INSERT INTO entries (user_id, entry_date, income, expenses, note, updated_at)
        VALUES ($1,$2,$3,$4,$5,NOW())
        ON CONFLICT (user_id, entry_date) DO UPDATE SET
          income=entries.income+EXCLUDED.income,
          expenses=(
            SELECT jsonb_object_agg(key,
              COALESCE((entries.expenses->>key)::numeric,0)+COALESCE((EXCLUDED.expenses->>key)::numeric,0))
            FROM jsonb_object_keys(entries.expenses||EXCLUDED.expenses) key
          ),
          note=CASE WHEN entries.note='' THEN EXCLUDED.note ELSE entries.note||' | '||EXCLUDED.note END,
          updated_at=NOW()
        RETURNING *`, [user.id, date, income||0, JSON.stringify(expenses||{}), note||''])
    }

    const row = result.rows[0]
    res.json({
      entry: {
        id: row.id, date: String(row.entry_date).slice(0,10),
        income: Number(row.income), expenses: row.expenses,
        note: row.note, corrected: row.corrected
      }
    })
  } catch (err) {
    console.error('Save entry error:', err.message)
    res.status(err.status||500).json({ error: err.message })
  }
}
