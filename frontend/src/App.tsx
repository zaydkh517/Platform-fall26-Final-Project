import { useEffect, useState } from 'react'

type SuperBowl = {
  number: string
  year: number
  winner: string
  winner_score: number
  loser: string
  loser_score: number
  mvp: string
}

function App() {
  const [bowls, setBowls] = useState<SuperBowl[]>([])
  const [index, setIndex] = useState(0)

  // Load every Super Bowl once, then start on the newest one (last in the list)
  useEffect(() => {
    fetch('/api/super-bowls')
      .then((res) => res.json())
      .then((data: SuperBowl[]) => {
        setBowls(data)
        setIndex(data.length - 1)
      })
  }, [])

  const bowl = bowls[index]
  if (!bowl) return <p>Loading...</p>

  return (
    <main>
      <button onClick={() => setIndex(index - 1)} disabled={index === 0}>Previous</button>
      <button onClick={() => setIndex(index + 1)} disabled={index === bowls.length - 1}>Next</button>

      <h1>Super Bowl {bowl.number} ({bowl.year})</h1>
      <p>{bowl.winner} {bowl.winner_score} – {bowl.loser} {bowl.loser_score}</p>
      <p>MVP: {bowl.mvp}</p>
    </main>
  )
}

export default App