import { useState } from 'react'
import { api } from './api'
import { imgSrc, prep } from './lib'
import Drop from './Drop'
export default function Admin({ products, reload, notify }) {
  const [key, setKey] = useState(sessionStorage.getItem('fr_admin') || ''), [f, setF] = useState({ name: '', description: '', color: '' })
  const [img, setImg] = useState(null), [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })
  const up = async file => { if (!file) return; try { setImg(await prep(file, { max: 768 })) } catch (e) { notify(e.message, 1) } }
  async function add() {
    if (!key) return notify('Enter the admin key.', 1); if (!f.name.trim()) return notify('Enter a product name.', 1); if (!img) return notify('Add a product image.', 1)
    setBusy(true)
    try {
      await api.addProduct({ name: f.name.trim(), category: 'fashion', description: f.description.trim(), colors: [f.color.trim() || 'Default'], image: img }, key)
      sessionStorage.setItem('fr_admin', key); setF({ name: '', description: '', color: '' }); setImg(null); await reload(); notify('Product added.')
    }
    catch (e) { notify(e.message, 1) } finally { setBusy(false) }
  }
  const del = async p => { try { await api.delProduct(p.id, key); await reload(); notify('Product deleted.') } catch (e) { notify(e.message, 1) } }
  return (
    <div className="stack"><div className="card"><h3>Add a product</h3>
      <div className="frm"><label>Admin key<input type="password" value={key} onChange={e => setKey(e.target.value)} /></label>
        <label>Name<input value={f.name} maxLength={80} onChange={set('name')} /></label>
        <label>Colour<input value={f.color} maxLength={20} placeholder="e.g. Navy" onChange={set('color')} /></label>
        <label>Description<input value={f.description} maxLength={200} onChange={set('description')} /></label></div>
      <Drop onFile={up}>{img ? <img src={img} className="pimg" alt="Product" /> : <><p>Click or drop the garment image</p><small>Clear photo on a plain background gives the best results.</small></>}</Drop>
      <div className="row"><button className="btn pri" disabled={busy} onClick={add}>{busy ? 'Adding…' : 'Add to catalogue'}</button></div></div>
      <div className="card"><h3>Catalogue</h3><table><tbody>{products.map(p => (
        <tr key={p.id}><td><img src={imgSrc(p)} alt="" width="44" height="44" /></td><td>{p.name}</td><td>{p.colors.join(', ')}</td>
          <td><button className="btn sm" onClick={() => del(p)}>Delete</button></td></tr>))}</tbody></table></div></div>)
}
