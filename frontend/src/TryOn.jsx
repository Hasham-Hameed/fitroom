import { useEffect, useState } from 'react'
import { api } from './api'
import { imgSrc, prep, toData, loadImg, blobOf, runTryOn, friendly, download } from './lib'
import Compare from './Compare'
import Drop from './Drop'

const Grid = ({ list, sel, onPick }) => (
  <div className="grid">{list.map(p => (
    <button key={p.id} className={'item' + (sel === p.id ? ' sel' : '')} onClick={() => onPick(p)}>
      <img src={imgSrc(p)} alt="" /><span>{p.name}</span></button>))}
    {!list.length && <p className="note">No products yet. Add some in Catalogue admin.</p>}</div>)

export default function TryOn({ products, notify }) {
  const [person, setPerson] = useState(null), [item, setItem] = useState(null), [color, setColor] = useState('')
  const [ok, setOk] = useState(false), [tok, setTok] = useState(localStorage.getItem('fr_hf') || '')
  const [st, setSt] = useState({ s: 'idle' }), [res, setRes] = useState([]), [cur, setCur] = useState(null)
  const [sim, setSim] = useState([]), [secs, setSecs] = useState(0), [saved, setSaved] = useState([])
  const fashion = products.filter(p => p.category === 'fashion')
  useEffect(() => { if (item) api.similar(item.id).then(setSim).catch(() => setSim([])) }, [item])
  const pick = p => { setItem(p); setColor(p.colors[0]) }
  const upload = async f => { if (!f) return; try { setPerson(await prep(f, { w: 768, h: 1024 })) } catch (e) { notify(e.message, 1) } }
  async function generate() {
    if (st.s === 'busy') return
    if (!person) return notify('Upload your photo first.', 1)
    if (!item) return notify('Pick a garment first.', 1)
    if (!ok) return notify('Tick the consent box to send your photo to the AI model.', 1)
    setSt({ s: 'busy' }); setSecs(0); const t0 = Date.now()
    const iv = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 1000)
    try {
      const gd = toData(await loadImg(imgSrc(item, color)), 768, 'image/jpeg', 768, 1024)
      const url = await runTryOn(await blobOf(person), await blobOf(gd), item.name, tok)
      const bi = await loadImg(URL.createObjectURL(await (await fetch(url)).blob()))
      const r = { id: crypto.randomUUID(), title: `${item.name} (${color})`, before: person, after: toData(bi, 1024, 'image/jpeg') }
      setRes(a => [r, ...a].slice(0, 10)); setCur(r); setSt({ s: 'idle' }); notify('Preview ready!')
    } catch (e) { console.error(e); const m = friendly(e); setSt({ s: 'err', m }); notify(m, 1) }
    finally { clearInterval(iv) }
  }
  const save = () => api.savePreview({ title: cur.title, image: cur.after })
    .then(() => { setSaved(a => [...a, cur.id]); notify('Saved. Find it in Saved & compare.') }).catch(e => notify(e.message, 1))
  const phase = secs < 8 ? 'Contacting the AI model…' : secs < 25 ? 'Waiting for a free GPU…' : secs < 90 ? 'Generating your preview…' : 'Still working. The queue is busy…'
  return (
    <div className="two">
      <div className="stack">
        <div className="card"><h3>1. Your photo</h3>
          <Drop onFile={upload}>{person ? <><img src={person} className="pimg" alt="Your photo" /><small>Cropped to 3:4. Click or drop to replace.</small></>
            : <><span className="big">📷</span><p>Drop a full-body photo or click to browse</p><small>JPG, PNG or WebP, up to 10 MB. Front-facing, plain background works best.</small></>}</Drop>
          <label className="chk"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />I allow this photo to be sent to the AI model to create my preview. It is not made public.</label></div>
        <div className="card"><h3>2. Pick a garment</h3><Grid list={fashion} sel={item?.id} onPick={pick} />
          {item && <><p className="sel-t"><b>{item.name}</b><br /><span className="note">{item.description}</span></p>
            <div className="sw"><b>Colour</b>{item.colors.map(c => <button key={c} title={c} aria-label={c} className={c === color ? 'on' : ''} style={{ background: c.startsWith('#') ? c : '#ddd' }} onClick={() => setColor(c)} />)}<span className="note">{color}</span></div></>}
          <details><summary className="note">Free GPU quota used up? Add a Hugging Face token</summary>
            <input type="text" placeholder="hf_..." value={tok} onChange={e => { setTok(e.target.value.trim()); localStorage.setItem('fr_hf', e.target.value.trim()) }} /></details></div>
        {item && <div className="card"><h3>You may also like</h3><Grid list={sim} onPick={pick} /></div>}
      </div>
      <div className="stack sticky">
        <div className="card stage"><div className="tape" />
          {st.s === 'busy' ? <div className="load"><div className="ring" /><p><b>{phase}</b> {secs}s</p><p className="note">The free tier can take 30–90 seconds.</p></div>
            : st.s === 'err' ? <div className="err">{st.m}</div>
            : cur ? <Compare before={cur.before} after={cur.after} />
            : <div className="ph"><span className="big">👗</span>Your preview will appear here.<br />Add a photo, pick a garment, then press Generate.</div>}</div>
        <div className="row"><button className="btn pri" disabled={st.s === 'busy'} onClick={generate}>{st.s === 'busy' ? 'Generating…' : '✨ Generate try-on'}</button>
          <button className="btn" disabled={!cur || saved.includes(cur?.id)} onClick={save}>♥ Save</button>
          <button className="btn" disabled={!cur} onClick={() => download(cur.after, 'fitroom-tryon.jpg')}>⬇ Download</button></div>
        <div className="strip">{res.map(r => <img key={r.id} src={r.after} alt={r.title} title={r.title} className={r.id === cur?.id ? 'on' : ''} onClick={() => setCur(r)} />)}</div>
        <p className="note">AI-generated previews are visual simulations. They do not guarantee exact fit, size or final product appearance.</p>
      </div>
    </div>)
}
