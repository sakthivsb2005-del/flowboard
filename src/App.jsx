import { useEffect, useRef, useState } from 'react'

const COLUMNS = ['To do', 'In progress', 'Done']
const KEY = 'flowboard-cards'

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

export default function App() {
  const [cards, setCards] = useState(load)
  const [title, setTitle] = useState('')
  const [query, setQuery] = useState('')
  const input = useRef(null)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(cards)) } catch {}
  }, [cards])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'c' && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT/.test(e.target.tagName)) {
        e.preventDefault()
        input.current.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const add = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    setCards([...cards, { id: crypto.randomUUID(), title: title.trim(), column: COLUMNS[0] }])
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
                  <input defaultValue={card.title} aria-label="Task title"
                    onBlur={(e) => {
                      const next = e.target.value.trim()
                      if (next) update(card.id, { title: next })
                      else e.target.value = card.title
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && e.target.blur()} />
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
    </main>
  )
}
