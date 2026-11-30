import React, { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { EXTERNAL_CONVERSATION_HINT } from './companion-client.mjs'
import { TavernIcon } from './TavernControls.jsx'

export const studioViews = [['state', '角色与剧情'], ['story', '沉浸阅读'], ['archive', '故事档案与开局']]
export const ownerPages = [['rp-story-kit', '角色与素材'], ['rp-database', '数据库'], ['rp-context', '上下文'], ['rp-gm', '故事 GM'], ['rp-last-step', '写作预设与正文'], ['loop-studio', '流程与模型']]
export const readStudioView = value => studioViews.some(([view]) => view === value) ? value : 'story'
const toolbarMenus = {
  assets: { label: '素材与世界书', icon: 'book', owners: ownerPages.slice(0, 3) },
  chain: { label: '流程与模型', icon: 'sliders', owners: ownerPages.slice(3) },
  assistant: { label: 'RP 助手', icon: 'assistant', owners: [] },
  extensions: { label: '扩展操作', icon: 'more', owners: [] },
}

export function StartStoryButton({ registry, hasOwnerTab, onOpenOwner, disabled = false }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const availability = useMemo(() => ({
    subscribe: listener => registry?.subscribe ? registry.subscribe(listener) : () => {},
    snapshot: () => registry?.get ? registry.get('rp-story-kit') !== undefined : hasOwnerTab?.('rp-story-kit') === true,
  }), [registry, hasOwnerTab])
  const available = useSyncExternalStore(availability.subscribe, availability.snapshot, availability.snapshot)
  async function start() {
    setBusy(true); setError('')
    try { await onOpenOwner('rp-story-kit', { view: 'start' }) }
    catch (cause) { setError(cause.message || String(cause)) }
    finally { setBusy(false) }
  }
  return <span className="dsh-rp-start"><button type="button" className="dsh-rp-start-button" disabled={disabled || busy || !available || !onOpenOwner} title={!available ? '启用 Story Kit 后可开始新故事。' : undefined} onClick={() => void start()}>开始新故事</button>{error && <span role="alert">{error}</span>}</span>
}

export function RpMenu({ view, registry, hasOwnerTab, onSelectView, onOpenOwner, onOpenCompanion, onMenuOpen, companionReason = 'RP 助手入口正在准备', extensions = null, workspace = false, group }) {
  const [opened, setOpened] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const root = useRef(null), trigger = useRef(null), surface = useRef(null)
  const outsideFocusFrame = useRef(null)
  const id = useId()
  const menuGroup = toolbarMenus[group]
  const owners = menuGroup?.owners ?? ownerPages
  const refreshCompanion = !group || group === 'assistant' ? onMenuOpen : undefined
  const availability = useMemo(() => ({
    subscribe: listener => registry?.subscribe ? registry.subscribe(listener) : () => {},
    snapshot: () => owners.map(([kind]) => registry?.get ? registry.get(kind) !== undefined : hasOwnerTab?.(kind) === true).join(','),
  }), [registry, hasOwnerTab, owners])
  const available = useSyncExternalStore(availability.subscribe, availability.snapshot, availability.snapshot).split(',')
  const close = (restoreFocus = true) => { setOpened(false); if (restoreFocus) trigger.current?.focus() }
  const items = () => [...(surface.current?.querySelectorAll('button:not(:disabled),a[href]') ?? [])]
  useEffect(() => () => { if (outsideFocusFrame.current !== null) cancelAnimationFrame(outsideFocusFrame.current) }, [])
  useEffect(() => {
    if (!opened) return
    refreshCompanion?.()
    const menu = surface.current
    menu.showPopover?.()
    const position = () => {
      const anchor = trigger.current.getBoundingClientRect()
      const width = Math.min(menuGroup ? 270 : 320, window.innerWidth - 16)
      const below = window.innerHeight - anchor.bottom - 12
      const above = anchor.top - 12
      const height = Math.max(120, Math.max(below, above))
      menu.style.width = `${width}px`
      menu.style.maxHeight = `${height}px`
      menu.style.left = `${Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8))}px`
      menu.style.top = below >= Math.min(menu.scrollHeight, 320) || below >= above ? `${anchor.bottom + 6}px` : 'auto'
      menu.style.bottom = menu.style.top === 'auto' ? `${window.innerHeight - anchor.top + 6}px` : 'auto'
    }
    position()
    const first = items()[0] ?? menu
    first.focus()
    const outside = event => {
      if (root.current?.contains(event.target)) return
      const origin = trigger.current
      close(false)
      if (outsideFocusFrame.current !== null) cancelAnimationFrame(outsideFocusFrame.current)
      outsideFocusFrame.current = requestAnimationFrame(() => {
        outsideFocusFrame.current = null
        const active = document.activeElement
        if ((!active || active === document.body || active === document.documentElement || !active.isConnected) && origin?.isConnected) origin.focus({ preventScroll: true })
      })
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      menu.hidePopover?.()
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
    }
  }, [opened, refreshCompanion, menuGroup])
  const select = async operation => {
    if (busy) return
    setError(''); setBusy(true)
    try { const result = operation(); if (result?.then) await result; close() }
    catch (cause) { setError(cause.message || String(cause)) }
    finally { setBusy(false) }
  }
  const onMenuKey = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return }
    if (event.key === 'Tab') { close(false); return }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()
    const buttons = items(), index = buttons.indexOf(document.activeElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length
    buttons[next]?.focus()
  }
  const current = studioViews.find(([key]) => key === view)?.[1]
  const label = menuGroup?.label ?? (workspace ? `工作区 · ${current || '角色与剧情'}` : 'RP')
  return <div className="dsh-rp-menu" ref={root}>
    <button ref={trigger} type="button" className={`dsh-rp-menu-trigger${menuGroup ? ' rp-tavern-button' : ''}`} aria-haspopup="menu" aria-expanded={opened} aria-controls={opened ? id : undefined} aria-label={label} title={menuGroup?.label} onClick={() => { setError(''); setOpened(value => !value) }} onKeyDown={event => { if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); setOpened(true) } }}>{menuGroup ? <TavernIcon name={menuGroup.icon} /> : <>{label}<span aria-hidden="true">▾</span></>}</button>
    {opened && <div ref={surface} id={id} popover="manual" role="menu" tabIndex={-1} aria-label={menuGroup?.label ?? 'RP 工作区菜单'} className="dsh-rp-menu-surface" onKeyDown={onMenuKey}>
      {!group && <section role="group" aria-label="故事"><p className="dsh-rp-menu-label">故事</p><button type="button" role="menuitem" disabled={busy || available[0] !== 'true'} onClick={() => void select(() => onOpenOwner('rp-story-kit', { view: 'start' }))}>开始新故事</button>{studioViews.map(([key, label]) => <button type="button" role="menuitemradio" key={key} aria-checked={view === key} disabled={busy} onClick={() => void select(() => onSelectView(key))}>{label}{view === key && <span aria-hidden="true">✓</span>}</button>)}</section>}
      {owners.length > 0 && <section role="group" aria-label={menuGroup?.label ?? '管理'}><p className="dsh-rp-menu-label">{menuGroup?.label ?? '管理'}</p>{owners.map(([kind, label], index) => <div key={kind} className="dsh-rp-menu-row"><button type="button" role="menuitem" disabled={busy || available[index] !== 'true'} onClick={() => void select(() => onOpenOwner(kind))}>{label}</button>{available[index] !== 'true' && <small>未启用对应插件</small>}</div>)}</section>}
      {(!group || group === 'assistant') && <section role="group" aria-label="助手"><p className="dsh-rp-menu-label">助手</p><button type="button" role="menuitem" disabled={busy || !onOpenCompanion} onClick={() => void select(onOpenCompanion)}>RP 助手</button><button type="button" role="menuitem" disabled={busy || !onOpenCompanion} title={EXTERNAL_CONVERSATION_HINT} onClick={() => void select(() => onOpenCompanion({ externalConversation: true }))}>从外部会话建故事</button><small>{EXTERNAL_CONVERSATION_HINT}</small>{!onOpenCompanion && <small>{companionReason}</small>}</section>}
      {extensions && <section role="group" aria-label="扩展操作" className="dsh-rp-menu-extensions" onClick={event => { if (event.target.closest('button:not(:disabled),a[href]')) close() }}><p className="dsh-rp-menu-label">扩展操作</p>{extensions}</section>}
      {error && <p role="alert" className="dsh-rp-menu-error">{error}</p>}
    </div>}
  </div>
}
