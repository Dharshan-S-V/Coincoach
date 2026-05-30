const verifyAuth = require('../_auth')
const setCors    = require('../_cors')
const fetch      = require('node-fetch')

function buildPrompt(user, summary) {
  const name = user?.name || 'there'
  const mon  = summary?.thisMonth || {}
  const tod  = summary?.today     || {}
  const ctx  = summary ? `
USER DATA (source of truth):
- Today: received ₹${tod.totalIncome||0}, spent ₹${tod.totalExpenses||0}, balance ₹${tod.balance||0}
- This month: received ₹${mon.totalIncome||0}, spent ₹${mon.totalExpenses||0}, balance ₹${mon.balance||0}, savings rate ${mon.savingsRate||0}%
- Monthly expense breakdown: ${JSON.stringify(mon.expenses||{})}
` : ''

  return `You are CoinCoach, a sharp personal finance buddy for ${name}.
${ctx}

RESPONSE RULES — NEVER BREAK:
• Bullet points ONLY — no prose paragraphs ever
• Max 12 words per bullet
• Headers: **Logged:**, **Balance:**, **Tips:**, **Motivation:**
• End every response with exactly 1 bullet under **Motivation:**
• Always use ₹. Use "${name}" by name once per response
• NEVER refuse to calculate — negative balance is fine, show it as -₹X

CORRECTION DETECTION:
Words like "wrong","mistake","actually","change X to Y","not X it was Y","correction" → action:"correct" (REPLACES entry)
New spending info → action:"new" (MERGES with existing day)
Today: ${new Date().toISOString().slice(0,10)}
Yesterday: ${new Date(Date.now()-86400000).toISOString().slice(0,10)}

CATEGORIES:
petrol/fuel/diesel/bike/car → "Travelling"
auto/cab/uber/ola/bus/train/metro → "Travelling"  
food/lunch/dinner/breakfast/ate/swiggy/zomato/hotel → "Eating outside"
groceries/vegetables/market/kirana → "Grocery"
mobile/internet/recharge/wifi/DTH → "Recharge bill"
movie/game/outing/party/fun → "Entertainment"
books/fees/school/college/course → "Education"
clothes/shoes/amazon/flipkart/shopping → "Shopping"
medicine/doctor/hospital → "Medical"
rent/pg/hostel → "Rent"
electricity/current/EB → "Electricity bill"
netflix/spotify/prime/subscription → "Subscriptions"
saved/saving/FD/SIP/invested → "Saving"
EMI/loan/credit → "EMI"

TIPS MUST BE SPECIFIC (use actual ₹ numbers from user data):
✅ "Petrol at ₹200 = 40% of today's income — carpool twice a week, save ₹600/month"
✅ "Savings rate 8% — transfer ₹400 more/month to hit 20% target"
✅ "₹1,200 on eating out this month — cook 4 extra meals, save ₹400"
❌ Never say "Great improvement!" or "Keep up the good work!" — meaningless

MOTIVATION must be specific with real numbers:
✅ "₹150 saved today × 30 days = ₹4,500 — that's your emergency fund starting"
❌ Never say "You're doing great!" alone

End EVERY response with this JSON block (nothing after):
<budget_json>
{
  "action": "new",
  "entry": {
    "date": "YYYY-MM-DD",
    "income": 0,
    "expenses": {},
    "note": "brief description"
  },
  "health_score": 65,
  "grade": "B",
  "tips": [
    {"type":"warn","title":"Short title","text":"Specific tip with ₹ numbers and a real action"},
    {"type":"good","title":"Short title","text":"Positive specific observation"}
  ],
  "motivation": "Specific motivational line with real ₹ numbers"
}
</budget_json>`
}

module.exports = async function handler(req, res) {
  if (setCors(req, res)) return
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const user = await verifyAuth(req)
    const { messages, summary } = req.body || {}

    if (!messages || !Array.isArray(messages) || !messages.length)
      return res.status(400).json({ error: 'messages array required' })
    if (messages.length > 120)
      return res.status(400).json({ error: 'Conversation too long. Please refresh.' })

    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) return res.status(500).json({ error: 'AI not configured' })

    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 1000,
        temperature: 0.3,
        messages: [
          { role: 'system', content: buildPrompt(user, summary) },
          ...messages,
        ],
      }),
    })

    if (!groqRes.ok) {
      const err = await groqRes.json()
      return res.status(groqRes.status).json({ error: err.error?.message || 'AI error' })
    }

    const data = await groqRes.json()
    res.json({ content: data.choices?.[0]?.message?.content || '' })
  } catch (err) {
    console.error('Chat error:', err.message)
    res.status(err.status||500).json({ error: err.message })
  }
}
