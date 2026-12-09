import { useEffect, useMemo, useState } from 'react'

type SuperBowl = {
  number: string
  year: number
  date: string
  winner: string
  winner_score: number
  loser: string
  loser_score: number
  mvp: string
}

type Leader = {
  team: string
  category: string
  player: string
  stats: string
}

type Detail = SuperBowl & {
  venue: string | null
  leaders: Leader[]
  team_stats: Record<string, Record<string, string>>
}

type DetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: Detail }

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}


function App() {
  const [bowls, setBowls] = useState<SuperBowl[]>([])
  const [index, setIndex] = useState(0)
  const [listError, setListError] = useState(false)
  const [detail, setDetail] = useState<DetailState>({ status: 'loading' })
  const [retry, setRetry] = useState(0)

  // Load every Super Bowl once, then start on the newest one (last in the list)
  useEffect(() => {
    fetch('/api/super-bowls')
      .then((res) => {
        if (!res.ok) throw new Error('Request failed')
        return res.json()
      })
      .then((data: SuperBowl[]) => {
        setBowls(data)
        setIndex(data.length - 1)
      })
      .catch((err) => {
        console.error('List fetch failed:', err)
        setListError(true)
      })
  }, [])

  const bowl = bowls[index]
  const year = bowl?.year

  useEffect(() => {
    if (year === undefined) return
    const controller = new AbortController()
    setDetail({ status: 'loading' })

    fetch(`/api/super-bowls/${year}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null)
          throw new Error(body?.detail ?? 'Could not load game stats')
        }
        return res.json()
      })
      .then((data: Detail) => setDetail({ status: 'ready', data }))
      .catch((err: Error) => {
        if (err.name === 'AbortError') return
        setDetail({ status: 'error', message: err.message })
      })

    return () => controller.abort()
  }, [year, retry])

  const leaderGroups = useMemo(() => {
    if (detail.status !== 'ready') return []
    const groups = new Map<string, Leader[]>()
    for (const leader of detail.data.leaders) {
      groups.set(leader.category, [...(groups.get(leader.category) ?? []), leader])
    }
    return [...groups.entries()]
  }, [detail])

  const statTeams = useMemo(() => {
    if (detail.status !== 'ready') return []
    const names = Object.keys(detail.data.team_stats)
    return names.sort((a, b) => Number(b === detail.data.winner) - Number(a === detail.data.winner))
  }, [detail])

  if (listError) return <p>Could not load the Super Bowl list. Check that the API is running, then refresh.</p>

  if (!bowl) return <p>Loading...</p>


  const statLabels =
    detail.status === 'ready' && statTeams.length > 0
      ? Object.keys(detail.data.team_stats[statTeams[0]])
      : []


  return (

    <div className="page-shell">
      <nav className="nav">
        <span className="brand">
          <span className="brand-mark">SB</span>
          Super Bowl Archive
      </span>
      </nav>

      <main className="game">
        <div className="game-controls">
          <button className="reset-button" onClick={() => setIndex(index - 1)} disabled={index === 0}>
            ← Previous
          </button>

          <select
            className="year-select"
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            aria-label="Jump to a Super Bowl"
          >
            {bowls
              .map((b, i) => ({ b, i }))
              .reverse()
              .map(({ b, i }) => (
                <option key={b.year} value={i}>
                  Super Bowl {b.number} ({b.year})
                </option>
              ))}
          </select>

          <button
            className="reset-button"
            onClick={() => setIndex(index + 1)}
            disabled={index === bowls.length - 1}
          >
            Next →
          </button>
        </div>

        <header className="game-header">
          <h1>Super Bowl {bowl.number}</h1>
          <p className="game-meta">
            {formatDate(bowl.date)}
            {detail.status === 'ready' && detail.data.venue ? `, ${detail.data.venue}` : ''}
          </p>
        </header>

        <section className="scoreboard" aria-label="Final score">
          <div className="score-row winner">
            <span className="score-team">
              {bowl.winner}
              <span className="winner-tag">Champion</span>
            </span>
            <strong className="score-value">{bowl.winner_score}</strong>
          </div>
          <div className="score-row">
            <span className="score-team">{bowl.loser}</span>
            <strong className="score-value">{bowl.loser_score}</strong>
          </div>
          <div className="mvp-row">
            <span className="counter-label">Game MVP</span>
            <span className="mvp-name">{bowl.mvp}</span>
          </div>
        </section>

        {detail.status === 'loading' && <p className="state-message">Loading game stats…</p>}

        {detail.status === 'error' && (
          <div className="state-message">
            <p>{detail.message}</p>
            <button className="reset-button" onClick={() => setRetry((r) => r + 1)}>
              Try again
            </button>
          </div>
        )}

        {detail.status === 'ready' && (
          <>
            {leaderGroups.length > 0 && (
              <section className="panel">
                <h2>Stat leaders</h2>
                <div className="leader-grid">
                  {leaderGroups.map(([category, leaders]) => (
                    <div className="leader-card" key={category}>
                      <h3>{category}</h3>
                      {leaders.map((l) => (
                        <div className="leader-entry" key={`${category}-${l.team}`}>
                          <span className="leader-team">{l.team}</span>
                          <span className="leader-player">{l.player}</span>
                          <span className="leader-stats">{l.stats}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {statTeams.length > 0 && (
              <section className="panel">
                <h2>Team stats</h2>
                <div className="table-wrap">
                  <table className="stats-table">
                    <thead>
                      <tr>
                        <th scope="col">Stat</th>
                        {statTeams.map((team) => (
                          <th scope="col" key={team}>
                            {team}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {statLabels.map((label) => (
                        <tr key={label}>
                          <th scope="row">{label}</th>
                          {statTeams.map((team) => (
                            <td key={team}>{detail.data.team_stats[team][label] ?? '–'}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {leaderGroups.length === 0 && statTeams.length === 0 && (
              <p className="state-message">ESPN has no detailed stats for this game.</p>
            )}
          </>
        )}
      </main>

      <footer>
        <span>Results and stats from ESPN</span>
      </footer>
    </div>
  )
}
      

export default App