import { useEffect, useState } from 'react'

type Health = {
  status: string
  service: string
}

function App() {
  const [health, setHealth] = useState<Health | null>(null)
  const [count, setCount] = useState(0)

  useEffect(() => {
    fetch('/api/health')
      .then((response) => {
        if (!response.ok) throw new Error('API unavailable')
        return response.json()
      })
      .then(setHealth)
      .catch(() => setHealth({ status: 'offline', service: 'fastapi' }))
  }, [])

  return (
    <main className="page-shell">
      <nav className="nav" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="Platform home">
          <span className="brand-mark">P</span>
          <span>Platform</span>
        </a>
        <div className="nav-status">
          <span className={`status-dot ${health?.status === 'ok' ? 'online' : ''}`} />
          {health?.status === 'ok' ? 'API connected' : 'Connecting'}
        </div>
      </nav>

      <section className="hero" id="top">
        <div className="eyebrow"><span /> Full-stack workspace</div>
        <h1>Build something<br /><em>remarkable.</em></h1>
        <p className="subtitle">
          A focused React interface powered by a FastAPI backend.
          Designed for your next idea.
        </p>

        <div className="actions">
          <button className="primary-button" onClick={() => setCount((value) => value + 1)}>
            Try the counter
            <span aria-hidden="true">→</span>
          </button>
          <a className="secondary-link" href="http://localhost:8001/docs" target="_blank" rel="noreferrer">
            View API docs
          </a>
        </div>

        <div className="counter-card" aria-live="polite">
          <div>
            <span className="counter-label">Counter</span>
            <strong>{count}</strong>
          </div>
          <button
            className="reset-button"
            onClick={() => setCount(0)}
            disabled={count === 0}
            aria-label="Reset counter"
          >
            Reset
          </button>
        </div>
      </section>

      <footer>
        <span>FastAPI · React · Vite</span>
        <span>{health ? `${health.service} / ${health.status}` : 'Loading API'}</span>
      </footer>
    </main>
  )
}

export default App
