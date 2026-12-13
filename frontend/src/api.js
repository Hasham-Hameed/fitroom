const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
export const owner = (() => {
  let k = localStorage.getItem('fr_owner')
  if (!k) { k = crypto.randomUUID(); localStorage.setItem('fr_owner', k) }
  return k
})()
async function req(path, { method = 'GET', body, admin } = {}) {
  const h = { 'X-Owner': owner }
  if (body) h['Content-Type'] = 'application/json'
  if (admin) h['X-Admin-Key'] = admin
  let r
  try { r = await fetch(BASE + path, { method, headers: h, body: body && JSON.stringify(body) }) }
  catch { throw new Error('Cannot reach the server. Check your connection and the API address.') }
  if (!r.ok) {
    let m = 'Request failed (' + r.status + ')'
    try { const j = await r.json(); if (typeof j.detail === 'string') m = j.detail; else if (Array.isArray(j.detail)) m = 'Please check the form fields.' } catch { }
    throw new Error(m)
  }
  return r.status === 204 ? null : r.json()
}
export const api = {
  products: () => req('/api/products'),
  similar: id => req(`/api/products/${id}/similar`),
  addProduct: (b, admin) => req('/api/products', { method: 'POST', body: b, admin }),
  delProduct: (id, admin) => req(`/api/products/${id}`, { method: 'DELETE', admin }),
  previews: () => req('/api/previews'),
  savePreview: b => req('/api/previews', { method: 'POST', body: b }),
  delPreview: id => req(`/api/previews/${id}`, { method: 'DELETE' })
}
