import { useState, useEffect, useCallback } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { getListById } from '../data/lists'
import { supabase } from '../lib/supabase'
import './TryIt.css'

export default function TryIt() {
  const { listId } = useParams()
  const navigate = useNavigate()
  const list = getListById(listId)

  const [ranked, setRanked] = useState([])
  const [state, setState] = useState(null)
  const [history, setHistory] = useState([])
  const [done, setDone] = useState(false)
  const [shareUrl, setShareUrl] = useState('')
  const [sharing, setSharing] = useState(false)
  const [showBanner, setShowBanner] = useState(false)

  useEffect(() => {
    if (!list) return
    // Shuffle the list to start
    const shuffled = [...list.films].sort(() => Math.random() - 0.5)
    const firstFilm = shuffled[0]
    const rest = shuffled.slice(1)
    // Start with first film ranked, begin inserting second
    setRanked([firstFilm.id])
    if (rest.length > 0) {
      setState({
        candidate: rest[0].id,
        queue: rest.slice(1).map(f => f.id),
        low: 0,
        high: 1,
        mid: 0,
        ranked: [firstFilm.id]
      })
    }
  }, [listId])

  const filmMap = list
    ? Object.fromEntries(list.films.map(f => [f.id, f]))
    : {}

  const choose = useCallback((candidateWins) => {
    if (!state) return
    const { candidate, queue, low, high, mid, ranked: currentRanked } = state
    setHistory(h => [...h, state])

    let newLow = low
    let newHigh = high

    if (candidateWins) {
      newHigh = mid
    } else {
      newLow = mid + 1
    }

    if (newLow >= newHigh) {
      const newRanked = [...currentRanked]
      newRanked.splice(newLow, 0, candidate)

      if (queue.length === 0) {
        setRanked(newRanked)
        setState(null)
        setDone(true)
        setShowBanner(true)
        return
      }

      const nextCandidate = queue[0]
      const nextQueue = queue.slice(1)
      const newState = {
        candidate: nextCandidate,
        queue: nextQueue,
        low: 0,
        high: newRanked.length,
        mid: Math.floor(newRanked.length / 2),
        ranked: newRanked
      }
      setRanked(newRanked)
      setState(newState)
    } else {
      const newMid = Math.floor((newLow + newHigh) / 2)
      setState({ ...state, low: newLow, high: newHigh, mid: newMid })
    }
  }, [state])

  function undo() {
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setState(prev)
    setDone(false)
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

  async function handleShare() {
    setSharing(true)
    const currentRanked = done ? ranked : state?.ranked || ranked
    const shareData = {
      list_id: listId,
      list_title: list.title,
      ranked: currentRanked,
      films: list.films,
      created_at: new Date().toISOString()
    }
    const { data, error } = await supabase
      .from('guest_shares')
      .insert({ data: shareData })
      .select('id')
      .single()

    if (!error && data) {
      const url = window.location.origin + '/share/' + data.id
      setShareUrl(url)
      navigator.clipboard.writeText(url).catch(() => {})
    }
    setSharing(false)
  }

  function handleSaveAndContinue() {
    // Store current progress in sessionStorage so signup can pick it up
    const currentRanked = done ? ranked : state?.ranked || ranked
    sessionStorage.setItem('guest_progress', JSON.stringify({
      listId,
      listTitle: list.title,
      ranked: currentRanked,
      films: list.films
    }))
    navigate('/signup?from=guest')
  }

  if (!list) return (
    <div className="tryit-notfound">
      <h2>List not found</h2>
      <Link to="/">← Back to home</Link>
    </div>
  )

  const totalFilms = list.films.length
  const rankedCount = done ? ranked.length : (state?.ranked?.length || 0)
  const progress = Math.round((rankedCount / totalFilms) * 100)

  const candidate = state ? filmMap[state.candidate] : null
  const checkpoint = state ? filmMap[state.ranked[state.mid]] : null

  return (
    <div className="tryit">
      <div className="tryit-grain" />

      <header className="tryit-header">
        <Link to="/" className="tryit-logo">CINÉRANK</Link>
        <div className="tryit-list-name">{list.title}</div>
        <div className="tryit-progress-text">{rankedCount} / {totalFilms} ranked</div>
      </header>

      <div className="tryit-progress-bar">
        <div className="tryit-progress-fill" style={{ width: progress + '%' }} />
      </div>

      <main className="tryit-main">
        {!done && state && candidate && checkpoint && (
          <div className="tryit-arena">
            <div className="tryit-label">Which film ranks higher?</div>
            <div className="tryit-cards">
              <div className="tryit-card" onClick={() => choose(true)}>
                <div className="tryit-card-badge">← Better film</div>
                <div className="tryit-card-title">{candidate.title}</div>
                <div className="tryit-card-year">{candidate.year}</div>
              </div>
              <div className="tryit-vs">VS</div>
              <div className="tryit-card" onClick={() => choose(false)}>
                <div className="tryit-card-badge">Better film →</div>
                <div className="tryit-card-title">{checkpoint.title}</div>
                <div className="tryit-card-year">{checkpoint.year}</div>
              </div>
            </div>
            <div className="tryit-actions">
              <button className="tryit-undo" onClick={undo} disabled={history.length === 0}>
                ↩ Undo
              </button>
              <div className="tryit-shortcuts">← → arrow keys · Z to undo</div>
            </div>
          </div>
        )}

        {done && (
          <div className="tryit-results">
            <div className="tryit-results-icon">🏆</div>
            <h2 className="tryit-results-title">Your {list.title} ranking</h2>
            <div className="tryit-results-list">
              {ranked.map((id, idx) => {
                const film = filmMap[id]
                if (!film) return null
                return (
                  <div key={id} className="tryit-result-row">
                    <span className={`tryit-result-rank ${idx < 3 ? 'gold' : ''}`}>{idx + 1}</span>
                    <span className="tryit-result-title">{film.title}</span>
                    <span className="tryit-result-year">{film.year}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </main>

      {showBanner && (
        <div className="tryit-banner">
          <div className="tryit-banner-text">
            <strong>You're done!</strong> Save your ranking or share it with friends.
          </div>
          <div className="tryit-banner-actions">
            {shareUrl ? (
              <div className="tryit-share-url">
                <span>🔗 Copied!</span>
                <a href={shareUrl} target="_blank" rel="noopener noreferrer">{shareUrl}</a>
              </div>
            ) : (
              <button className="tryit-btn-share" onClick={handleShare} disabled={sharing}>
                {sharing ? 'Generating link…' : '🔗 Share results'}
              </button>
            )}
            <button className="tryit-btn-save" onClick={handleSaveAndContinue}>
              ✦ Save & create account
            </button>
          </div>
        </div>
      )}

      {!done && rankedCount > 5 && !showBanner && (
        <div className="tryit-sticky-cta">
          <button className="tryit-btn-save-sm" onClick={handleSaveAndContinue}>
            ✦ Save progress & sign up
          </button>
        </div>
      )}
    </div>
  )
}