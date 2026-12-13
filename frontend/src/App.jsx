import { useCallback, useEffect, useState } from 'react'
import { api } from './api'
import TryOn from './TryOn'
import Admin from './Admin'
import Saved from './Saved'
const TABS = [['try', 'Fashion try-on'], ['admin', 'Catalogue admin'], ['saved', 'Saved & compare']]
export default function App() {
  const [tab, setTab] = useState('try'), [products, setProducts] = useState(null), [err, setErr] = useState(''), [toasts, setToasts] = useState([])
  const notify = useCallback((m, bad) => { const id = Math.random(); setToasts(t => [...t, { id, m, bad }]); setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 5000) }, [])
  const reload = useCallback(async () => { try { setErr(''); setProducts(await api.products()) } catch (e) { setErr(e.message) } }, [])
  useEffect(() => { reload() }, [reload])
  return (<>
    <header><div className="logo">Fit<i>room</i></div>
      <nav>{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav></header>
    <main><div className="hero"><h1>See it on you before you buy it.</h1><p>Upload a photo, pick a garment from the catalogue and get an AI-generated preview. Save favourites and compare them side by side.</p></div>
      {err ? <div className="card err">{err}<br /><button className="btn" onClick={reload}>Try again</button></div>
        : !products ? <div className="load"><div className="ring" /><p>Loading catalogue…</p></div>
        : tab === 'try' ? <TryOn products={products} notify={notify} />
        : tab === 'admin' ? <Admin products={products} reload={reload} notify={notify} /> : <Saved notify={notify} />}</main>
    <footer>Previews come from a public Hugging Face model. Saved previews are stored privately in your account on our database.</footer>
    <div id="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className={'toast' + (t.bad ? ' err' : '')}>{t.m}</div>)}</div></>)
}
