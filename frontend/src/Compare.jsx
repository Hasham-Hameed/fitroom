import { useState } from 'react'
export default function Compare({ before, after }) {
  const [p, setP] = useState(50)
  return (
    <div className="cmp" style={{ '--p': p + '%' }}>
      <img src={after} alt="After" /><img className="bf" src={before} alt="Before" />
      <span className="ln" /><i className="tg tl">Before</i><i className="tg tr">After</i>
      <span className="sim">AI-generated visual simulation</span>
      <input type="range" min="0" max="100" value={p} onChange={e => setP(+e.target.value)} aria-label="Drag to compare before and after" />
    </div>)
}
