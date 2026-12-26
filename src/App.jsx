import { useEffect, useRef, useState } from 'react'

const COLUMNS = ['To do', 'In progress', 'Done']
const KEY = 'flowboard-cards'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

// Native dialog: traps focus and closes on Esc
function Dialog({ onClose, label, className, children }) {
  const ref = useRef(null)
  useEffect(() => { if (!ref.current.open) ref.current.showModal() }, [])
  return <dialog ref={ref} className={className} aria-label={label} onClose={onClose}>{children}</dialog>
}

function Details({ card, update, remove, onClose }) {
  const set = (key) => (e) => update(card.id, { [key]: e.target.value })
  return (
    <Dialog onClose={onClose} label="Task details" className="panel">
      <label>Title<input value={card.title} onChange={set('title')} /></label>
      <label>Description<textarea rows="5" value={card.description || ''} onChange={set('description')} /></label>
      <label>Status<select value={card.column} onChange={set('column')}>
        {COLUMNS.map((c) => <option key={c}>{c}</option>)}</select></label>
      <label>Priority<select value={card.priority || ''} onChange={set('priority')}>
        <option value="">None</option><option>Low</option><option>Medium</option><option>High</option></select></label>
      <label>Label<input value={card.label || ''} onChange={set('label')} placeholder="bug, design…" /></label>
      <label>Due date<input type="date" value={card.due || ''} onChange={set('due')} /></label>
      <div className="actions">
        <button onClick={() => { remove(card.id); onClose() }}>Delete task</button>
        <button onClick={onClose}>Close</button>
      </div>
    </Dialog>
  )
}

function CommandMenu({ cards, create, open, update, onClose }) {
  const [text, setText] = useState('')
  const [index, setIndex] = useState(0)
  const name = text.trim()
  const all = cards.flatMap((c) => [
    { label: `Open: ${c.title}`, run: () => open(c.id) },
    ...COLUMNS.filter((col) => col !== c.column).map((col) => (
      { label: `Move "${c.title}" to ${col}`, run: () => update(c.id, { column: col }) })),
  ])
  const items = all.filter((i) => i.label.toLowerCase().includes(name.toLowerCase())).slice(0, 8)
  if (name) items.push({ label: `Create task: ${name}`, run: () => create(name) })
  const run = (item) => { if (item) { onClose(); item.run() } }
  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setIndex((index + step + items.length) % (items.length || 1))
    } else if (e.key === 'Enter') { e.preventDefault(); run(items[index]) }
  }
  return (
    <Dialog onClose={onClose} label="Command menu" className="menu">
      <input autoFocus value={text} onKeyDown={onKey} aria-label="Command"
        onChange={(e) => { setText(e.target.value); setIndex(0) }}
        placeholder="Search tasks or type a new one" />
      {items.map((item, i) => (
        <button key={item.label + i} className={i === index ? 'active' : ''} onClick={() => run(item)}>{item.label}</button>
      ))}
    </Dialog>
  )
}

export default function App() {
  const [cards, setCards] = useState(load)
  const [title, setTitle] = useState('')
  const [query, setQuery] = useState('')
  const input = useRef(null)
  const [openId, setOpenId] = useState(null)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(cards)) } catch {}
  }, [cards])

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!document.querySelector('dialog[open]')) setMenu(true)
        return
      }
      if (document.querySelector('dialog[open]')) return
      if (e.key === 'c' && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) {
        e.preventDefault()
        input.current.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const create = (name) =>
    setCards((list) => [...list, { id: crypto.randomUUID(), title: name, column: COLUMNS[0] }])
  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    create(title.trim())
    setTitle('')
  }
  const update = (id, changes) =>
    setCards((list) => list.map((c) => (c.id === id ? { ...c, ...changes } : c)))
  const remove = (id) => setCards((list) => list.filter((c) => c.id !== id))

  return (
    <main>
      <header>
        <h1>FlowBoard</h1>
        <form onSubmit={add}>
          <input ref={input} value={title} onChange={(e) => setTitle(e.target.value)}
            placeholder="New task (press C)" aria-label="New task" />
          <button>Add task</button>
        </form>
        <button onClick={() => setMenu(true)}>Commands (Ctrl+K)</button>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks" aria-label="Search tasks" />
      </header>
      <div className="board">
        {COLUMNS.map((column) => {
          const shown = cards.filter((c) => c.column === column &&
            c.title.toLowerCase().includes(query.toLowerCase()))
          return (
            <section key={column} onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                update(e.dataTransfer.getData('text/plain'), { column })
              }}>
              <h2>{column} <span>{shown.length}</span></h2>
              {shown.length === 0 && <p>{query ? 'No matching tasks' : 'No tasks here yet'}</p>}
              {shown.map((card) => (
                <article key={card.id} draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', card.id)}>
                  <button className="title" onClick={() => setOpenId(card.id)}>{card.title || 'Untitled'}</button>
                  <p className="meta">
                    {card.priority && <b className={card.priority}>{card.priority} priority</b>}
                    {card.label && <span>{card.label}</span>}
                    {card.due && <span>Due {card.due}</span>}
                  </p>
                  <div>
                    <select value={card.column} aria-label="Move to"
                      onChange={(e) => update(card.id, { column: e.target.value })}>
                      {COLUMNS.map((name) => <option key={name}>{name}</option>)}
                    </select>
                    <button onClick={() => remove(card.id)}>Delete</button>
                  </div>
                </article>
              ))}
            </section>
          )
        })}
      </div>
      {cards.some((c) => c.id === openId) && (
        <Details card={cards.find((c) => c.id === openId)} update={update} remove={remove}
          onClose={() => setOpenId(null)} />
      )}
      {menu && <CommandMenu cards={cards} create={create} open={setOpenId} update={update}
        onClose={() => setMenu(false)} />}
    </main>
  )
}
