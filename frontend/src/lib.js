import { Client } from '@gradio/client'
const W = (w, h, b) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`
const neck = '<path d="M160 64Q200 120 240 64" fill="none" stroke="#0003" stroke-width="10"/>'
export const SVG = {
  tee: c => W(400, 520, `<path d="M120 60 200 88 280 60 380 124 340 204 300 184V480H100V184L60 204 20 124Z" fill="${c}"/>${neck}`),
  dress: c => W(400, 520, `<path d="M140 40H180Q200 100 220 40H260L300 180 280 220 380 490H20L120 220 100 180Z" fill="${c}"/><path d="M120 220H280" stroke="#0003" stroke-width="10"/>`),
  long: c => W(400, 520, `<path d="M120 60 200 88 280 60 390 140 370 440 320 440 300 220V480H100V220L80 440 30 440 10 140Z" fill="${c}"/>${neck}`)
}
export const imgSrc = (p, color) => p.image || (SVG[p.type] ? 'data:image/svg+xml;utf8,' + encodeURIComponent(SVG[p.type](color || p.colors[0])) : '')
export const loadImg = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('This image could not be read. Try another file.')); i.src = s })
export function toData(i, max, type, w, h) {
  const s = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas')
  c.width = w || Math.round(i.width * s); c.height = h || Math.round(i.height * s)
  const x = c.getContext('2d')
  if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height) }
  if (w) { const k = Math.max(w / i.width, h / i.height), dw = i.width * k, dh = i.height * k; x.drawImage(i, (w - dw) / 2, (h - dh) / 2, dw, dh) }
  else x.drawImage(i, 0, 0, c.width, c.height)
  return c.toDataURL(type, 0.88)
}
export async function prep(f, o = {}) {
  if (!f) throw new Error('No file selected.')
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) throw new Error('Unsupported format. Please use a JPG, PNG or WebP image.')
  if (f.size > 10485760) throw new Error('File is larger than 10 MB. Please choose a smaller image.')
  const u = URL.createObjectURL(f); let i
  try { i = await loadImg(u) } finally { URL.revokeObjectURL(u) }
  if (i.width < 200 || i.height < 200) throw new Error('Image is too small. Minimum size is 200×200 pixels.')
  return toData(i, o.max || 1024, o.type || 'image/jpeg', o.w, o.h)
}
export const blobOf = async d => (await fetch(d)).blob()
export function download(href, name) { const a = document.createElement('a'); a.href = href; a.download = name; document.body.append(a); a.click(); a.remove() }
export async function runTryOn(person, garm, desc, token) {
  const app = await Client.connect(import.meta.env.VITE_HF_SPACE || 'yisol/IDM-VTON', token ? { hf_token: token } : {})
  const job = app.predict('/tryon', [{ background: person, layers: [], composite: null }, garm, desc, true, false, 30, 42])
  const r = await Promise.race([job, new Promise((_, no) => setTimeout(() => no(new Error('Timed out after 3 minutes. The free model may be busy. Try again.')), 180000))])
  const o = r?.data?.[0]
  if (!o?.url) throw new Error('The model returned no image. Try a clearer photo or another garment.')
  return o.url
}
export function friendly(e) {
  const m = String(e?.message || e?.detail || e || '')
  if (/quota|gpu|exceeded/i.test(m)) return 'The free GPU quota is used up. Add a free Hugging Face token under the garment list, or try again later.'
  if (/failed to fetch|network|load failed/i.test(m)) return 'Could not reach the AI model. Check your connection and try again.'
  if (/not found|sleeping|paused|runtime/i.test(m)) return 'The AI model is unavailable right now. Try again shortly.'
  return m && m.length < 200 ? m : 'Something went wrong while generating. Please try again.'
}
