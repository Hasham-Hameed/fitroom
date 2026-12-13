import { useEffect, useState } from 'react'
import { api } from './api'
import { download } from './lib'
export default function Saved({ notify }) {
  const [list, setList] = useState(null), [pick, setPick] = useState([])
  useEffect(() => { api.previews().then(setList).catch(e => { setList([]); notify(e.message, 1) }) }, [])
  const tick = (id, on) => { if (on && pick.length >= 4) return notify('You can compare up to 4 previews.', 1); setPick(on ? [...pick, id] : pick.filter(x => x !== id)) }
  const rm = async id => { try { await api.delPreview(id); setList(l => l.filter(x => x.id !== id)); setPick(p => p.filter(x => x !== id)) } catch (e) { notify(e.message, 1) } }
  const sel = (list || []).filter(x => pick.includes(x.id))
  return (
    <div className="stack"><div className="card"><h3>Saved previews</h3><p className="note">Only you can see these. Tick up to 4 to compare side by side.</p>
      {list === null ? <p className="note">Loading…</p> : <div className="grid big-g">{list.map(x => (
        <div className="sv" key={x.id}><label className="chk"><input type="checkbox" checked={pick.includes(x.id)} onChange={e => tick(x.id, e.target.checked)} />{x.title}</label>
          <img src={x.image} alt={x.title} /><div className="row"><button className="btn sm" onClick={() => download(x.image, 'fitroom-preview.jpg')}>Download</button><button className="btn sm" onClick={() => rm(x.id)}>Delete</button></div></div>))}
        {!list.length && <p className="note">Nothing saved yet. Generate a preview and press Save.</p>}</div>}</div>
      <div className="card"><h3>Side-by-side comparison</h3>{sel.length ? <div className="cg">{sel.map(x => <figure key={x.id}><img src={x.image} alt={x.title} />{x.title}</figure>)}</div> : <p className="note">Select previews above to compare.</p>}</div></div>)
}
