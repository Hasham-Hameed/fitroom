import { useRef, useState } from 'react'
export default function Drop({ onFile, children }) {
  const ref = useRef(); const [hot, setHot] = useState(false)
  return (
    <div className={'dz' + (hot ? ' hot' : '')} role="button" tabIndex={0} onClick={() => ref.current.click()}
      onKeyDown={e => e.key === 'Enter' && ref.current.click()}
      onDragOver={e => { e.preventDefault(); setHot(true) }} onDragLeave={() => setHot(false)}
      onDrop={e => { e.preventDefault(); setHot(false); onFile(e.dataTransfer.files[0]) }}>
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" hidden onClick={e => e.stopPropagation()}
        onChange={e => { onFile(e.target.files[0]); e.target.value = '' }} />
      {children}
    </div>)
}
