const BASE = '/api'

function getToken()  { return localStorage.getItem('cc_token') }
function setToken(t) { t ? localStorage.setItem('cc_token', t) : localStorage.removeItem('cc_token') }

async function request(method, path, body) {
  const token   = getToken()
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${BASE}${path}`, {
      method, headers, credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('Cannot reach server. Make sure the app is running.')
  }

  let data
  try { data = await res.json() }
  catch { throw new Error(`Server error (${res.status})`) }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`)
    err.status = res.status
    throw err
  }

  if (data.token) setToken(data.token)
  return data
}

export const api = {
  register:    (name, email, password) => request('POST', '/auth/register', { name, email, password }),
  login:       (email, password)       => request('POST', '/auth/login',    { email, password }),
  logout:      ()                      => { setToken(null); return request('POST', '/auth/logout') },
  me:          ()                      => request('GET',  '/auth/me'),

  saveEntry:   (entry)       => request('POST', '/entries/save',    entry),
  getEntries:  (params = {}) => request('GET',  '/entries/list?' + new URLSearchParams(params)),
  getSummary:  ()            => request('GET',  '/entries/summary'),

  chat:        (messages, summary) => request('POST', '/chat/send', { messages, summary }),

  getToken, setToken,
  isLoggedIn: () => !!getToken(),
}
