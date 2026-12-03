// Same origin as the page; BASE_URL follows BASE_PATH, so a subpath deploy needs no change here
const API = `${import.meta.env.BASE_URL}api`

export class ApiError extends Error {
  // status 0 = no response at all (offline, server down)
  constructor(status, code) {
    super(code)
    this.status = status
    this.code = code
  }
}

async function request(method, path, body) {
  let res
  try {
    res = await fetch(`${API}${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(0, 'network')
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'unknown')
  return data
}

export const getContest = () => request('GET', '/contest')
export const getEvents = () => request('GET', '/events')
export const adminLogin = (password) => request('POST', '/admin/login', { password })
export const adminLogout = () => request('POST', '/admin/logout')
export const adminSession = () => request('GET', '/admin/session')
export const getResults = () => request('GET', '/admin/results')
export const setContestState = (state) => request('PUT', '/admin/contest-state', { state })
export const setEventEnded = (event, ended) => request('PUT', `/admin/events/${event}`, { ended })
export const setWinner = (place, name, description) => request('PUT', `/admin/winners/${place}`, { name, description })
export const deleteWinner = (place) => request('DELETE', `/admin/winners/${place}`)
