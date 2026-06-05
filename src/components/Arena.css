import { useState, useEffect, useCallback } from 'react'
import { useRankings } from '../contexts/RankingsContext'
import './Arena.css'

export default function Arena() {
  const { library, ranked, session, saveComparison, getMovie } = useRankings()
  const [state, setState] = useState(null)
  const [history, setHistory] = useState([])

  useEffect(() => {
    if (ranked.length === 0) return
    if (session) {
      setState(session)
    } else {
      initNext(ranked)
    }
  }, [])

  function initNext(currentRanked) {
    // Find first film in library not yet fully ranked
    const unranked = library.filter(f => !currentRanked.includes(f.id))
    if (unranked.length === 0) return
    const candidate = unranked[0].id
    setState({
      candidate,
      low: 0,
      high: currentRanked.length,
      mid: Math.floor(currentRanked.length / 2),
      ranked: currentRanked
    })
  }

  const choose = useCallback(async (candidateWins) => {
    if (!state) return
    const { candidate, low, high, mid, ranked: currentRanked } = state

    setHistory(h => [...h, state])

    let newLow = low
    let newHigh = high

    if (candidateWins) {
      newHigh = mid
    } else {
      newLow = mid + 1
    }

    if (newLow >= newHigh) {
      // Insert candidate at position
      const newRanked = [...currentRanked]
      newRanked.splice(newLow, 0, candidate)
      await saveComparison(newRanked, null)
      initNext(newRanked)
      setHistory([])
    } else {
      const newMid = Math.floor((newLow + newHigh) / 2)
      const newState = { candidate, low: newLow, high: newHigh, mid: newMid, ranked: currentRanked }
      setState(newState)
      await saveComparison(currentRanked, newState, true)
    }
  }, [state])

  async function undo() {
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setState(prev)
    await saveComparison(prev.ranked, prev, false)
  }

  useEffect(() => {
    function handleKey(e) {
      if (e.key === 'ArrowLeft') choose(true)
      if (e.key === 'ArrowRight') choose(false)
      if (e.key === 'z' || e.key === 'Z') undo()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [choose, undo])

  if (library.length === 0) {
    return (
      <div className="arena-empty">
        <div className="arena-empty-icon">🎬</div>
        <h2>No films yet</h2>
        <p>Import your Letterboxd list or add films manually to get started.</p>
      </div>
    )
  }

  const unrankedCount = library.filter(f => !ranked.includes(f.id)).length

  if (!state || unrankedCount === 0) {
    return (
      <div className="arena-empty">
        <div className="arena-empty-icon">🏆</div>
        <h2>All caught up</h2>
        <p>Every film in your library has been ranked. Add new films or re-rank existing ones.</p>
      </div>
    )
  }

  const candidate = getMovie(state.candidate)
  const checkpoint = getMovie(state.ranked[state.mid])
  if (!candidate || !checkpoint) return null

  const total = state.high - state.low
  const progress = total > 0 ? ((total - (state.high - state.low)) / total) * 100 : 0
  const currentPosition = state.mid + 1

  return (
    <div className="arena">
      <div className="arena-header">
        <div className="arena-label">Which film ranks higher?</div>
        <div className="arena-progress-wrap">
          <div className="arena-progress-text">
            Inserting at position ~{currentPosition} of {state.ranked.length + 1}
          </div>
          <div className="arena-progress-bar">
            <div className="arena-progress-fill" style={{ width: `${Math.max(5, progress)}%` }} />
          </div>
        </div>
      </div>

      <div className="arena-cards">
        <div className="arena-card" onClick={() => choose(true)}>
          <div className="arena-card-badge">← Better film</div>
          <div className="arena-card-title">{candidate.title}</div>
          <div className="arena-card-year">{candidate.year}</div>
          <div className="arena-card-rating">{'★'.repeat(Math.floor(candidate.rating))}{'½'.repeat(candidate.rating % 1 ? 1 : 0)}</div>
        </div>

        <div className="arena-vs">VS</div>

        <div className="arena-card" onClick={() => choose(false)}>
          <div className="arena-card-badge">Better film →</div>
          <div className="arena-card-title">{checkpoint.title}</div>
          <div className="arena-card-year">{checkpoint.year}</div>
          <div className="arena-card-rating">{'★'.repeat(Math.floor(checkpoint.rating))}{'½'.repeat(checkpoint.rating % 1 ? 1 : 0)}</div>
        </div>
      </div>

      <div className="arena-actions">
        <button className="arena-undo" onClick={undo} disabled={history.length === 0}>
          ↩ Undo
        </button>
        <div className="arena-shortcuts">← → arrow keys · Z to undo</div>
      </div>

      {unrankedCount > 1 && (
        <div className="arena-queue-count">{unrankedCount - 1} more films waiting to be ranked</div>
      )}
    </div>
  )
}