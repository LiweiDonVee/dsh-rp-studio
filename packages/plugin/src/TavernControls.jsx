import React, { useLayoutEffect, useRef } from 'react'

const paths = {
  chat: 'M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z M7 9h10m-10 4h7',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  book: 'M12 6c-3-2-6-3-9-2v15c3-1 6 0 9 2 3-2 6-3 9-2V4c-3-1-6 0-9 2Zm0 0v15',
  sliders: 'M4 7h6m4 0h6M4 17h10m4 0h2M10 4v6m4 4v6',
  assistant: 'M12 5V2m-2 0h4M4 9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v7a3 3 0 0 1-3 3h-3l-4 3v-3H7a3 3 0 0 1-3-3ZM9 11h.01m6 0h.01m-6 4h6',
  close: 'm6 6 12 12M18 6 6 18',
  menu: 'M4 6h16M4 12h16M4 18h16',
  more: 'M5 12h.01m7 0h.01m7 0h.01',
  send: 'm3 3 18 9-18 9 3-9-3-9Zm3 9h15',
  stop: 'M5 5h14v14H5z',
  basis: 'M6 3h9l3 3v15H6zM14 3v4h4M9 11h6m-6 4h6',
  versions: 'm8 7-5 5 5 5m8-10 5 5-5 5',
  edit: 'm14 5 5 5M4 20l1-5L16 4l4 4L9 19Z',
  branch: 'M8 7v10m0-5h5a4 4 0 0 0 4-4V7M10 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm9 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM10 19a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
}

export function TavernIcon({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'more' ? '3' : '1.7'} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
}

export function TavernButton({ label, icon, className = '', title = label, ...props }) {
  return <button type="button" className={`rp-tavern-button ${className}`} aria-label={label} title={title} {...props}><TavernIcon name={icon} /></button>
}

export function TavernDrawer({ id, label, onClose, children }) {
  const close = useRef(null)
  useLayoutEffect(() => { close.current?.focus({ preventScroll: true }) }, [])
  return <>
    <div className="rp-tavern-scrim" aria-hidden="true" onClick={onClose} />
    <section id={id} className="rp-tavern-drawer" aria-label={label} onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }}>
      <header><h2>{label}</h2><button ref={close} type="button" className="rp-tavern-button" aria-label={`关闭${label}`} title="关闭" onClick={onClose}><TavernIcon name="close" /></button></header>
      {children}
    </section>
  </>
}
