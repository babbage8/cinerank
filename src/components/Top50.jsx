import { useState, useEffect } from 'react'
import { useRankings } from '../contexts/RankingsContext'
import './Top50.css'

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY
const POSTER_CACHE_KEY = 'cinerank_poster_cache_v1'

const TMDB_OVERRIDES = {
}

export default function Top50() {
  const { ranked, getMovie } = useRankings()
  const [posters, setPosters] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadText, setLoadText] = useState('Loading posters…')

  useEffect(() => {
    loadPosters()
  }, [])

  async function loadPosters() {
    const cached = JSON.parse(localStorage.getItem(POSTER_CACHE_KEY) || '{}')
    const top50 = ranked.slice(0, 50).map(id => getMovie(id)).filter(Boolean)
    const needed = top50.filter(f => !cached[f.id])

    if (needed.length === 0) {
      setPosters(cached)
      setLoading(false)
      return
    }

    const updated = { ...cached }
    const BATCH = 5
    for (let i = 0; i < needed.length; i += BATCH) {
      const batch = needed.slice(i, i + BATCH)
      setLoadText(`Loading posters… ${Math.min(i + BATCH, needed.length)}/${needed.length}`)
      await Promise.all(batch.map(async (film) => {
        try {
          const searchTitle = TMDB_OVERRIDES[film.id] || film.title
          const res = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(searchTitle)}&year=${film.year}`
          )
          const data = await res.json()
          const hit = data.results?.[0]
          updated[film.id] = hit?.poster_path
            ? `https://image.tmdb.org/t/p/w185${hit.poster_path}`
            : null
        } catch(e) { updated[film.id] = null }
      }))
      await new Promise(r => setTimeout(r, 150))
    }

    try { localStorage.setItem(POSTER_CACHE_KEY, JSON.stringify(updated)) } catch(e) {}
    setPosters(updated)
    setLoading(false)
  }

  async function downloadCard() {
    const btn = document.getElementById('top50-download-btn')
    btn.disabled = true
    btn.textContent = '⏳ Generating…'
    try {
      if (!window.html2canvas) {
        await new Promise((res, rej) => {
          const s = document.createElement('script')
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
          s.onload = res; s.onerror = rej
          document.head.appendChild(s)
        })
      }
      const card = document.getElementById('top50-card')
      const canvas = await window.html2canvas(card, {
        backgroundColor: '#0a0a0f',
        scale: 2,
        useCORS: true,
        logging: false
      })
      const link = document.createElement('a')
      link.download = 'my-top-50-films.png'
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch(e) {
      alert('Download failed — try right-clicking the card and saving as image.')
    }
    btn.disabled = false
    btn.textContent = '⬇ Download Card'
  }

  const top50 = ranked.slice(0, 50).map(id => getMovie(id)).filter(Boolean)

  if (ranked.length < 10) {
    return (
      <div className="top50-empty">
        <div className="top50-empty-icon">🎬</div>
        <h2>Not enough films ranked yet</h2>
        <p>Rank at least 10 films to generate your Top 50 card.</p>
      </div>
    )
  }

  return (
    <div className="top50">
      <div className="top50-controls">
        <div>
          <h2 className="top50-title">Top 50 Card</h2>
          <p className="top50-desc">A shareable poster grid of your top {Math.min(50, ranked.length)} ranked films</p>
        </div>
        <button
          id="top50-download-btn"
          className="top50-download-btn"
          onClick={downloadCard}
          disabled={loading}
        >
          ⬇ Download Card
        </button>
      </div>

      {loading ? (
        <div className="top50-loading">
          <div className="top50-spinner" />
          <div>{loadText}</div>
        </div>
      ) : (
        <div className="top50-card-wrap">
          <div id="top50-card" className="top50-card">
            <div className="top50-card-header">
              <div className="top50-card-title">My Top 50 Films of All Time</div>
              <div className="top50-card-sub">
                Ranked · {new Date().getFullYear()}
              </div>
            </div>
            <div className="top50-grid">
              {top50.map((film, idx) => {
                const rank = idx + 1
                const poster = posters[film.id]
                return (
                  <div key={film.id} className="top50-poster">
                    {poster
                      ? <img src={poster} alt={film.title} crossOrigin="anonymous" />
                      : (
                        <div className="top50-no-poster">
                          <span className="top50-no-poster-icon">🎬</span>
                          <span className="top50-no-poster-title">{film.title}</span>
                        </div>
                      )
                    }
                    <div className={`top50-rank ${rank <= 3 ? 'gold' : ''}`}>{rank}</div>
                    <div className="top50-hover">
                      <span>{film.title}</span>
                      <span>{film.year}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="top50-card-footer">cinérank · personal film rankings</div>
          </div>
        </div>
      )}
    </div>
  )
}