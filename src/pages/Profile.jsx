import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import './Profile.css'

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY
const POSTER_CACHE_KEY = 'cinerank_poster_cache_v1'

export default function Profile() {
  const { username } = useParams()
  const [profile, setProfile] = useState(null)
  const [rankings, setRankings] = useState(null)
  const [posters, setPosters] = useState({})
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('rank')

  useEffect(() => {
    loadProfile()
  }, [username])

  async function loadProfile() {
    setLoading(true)
    const { data: profileData } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username.toLowerCase())
      .single()

    if (!profileData) { setNotFound(true); setLoading(false); return }
    setProfile(profileData)

    const { data: rankingsData } = await supabase
      .from('rankings')
      .select('*')
      .eq('user_id', profileData.id)
      .single()

    if (rankingsData) {
      setRankings(rankingsData)
      loadPosters(rankingsData.ranked, rankingsData.library)
    }
    setLoading(false)
  }

  async function loadPosters(ranked, library) {
    const cached = JSON.parse(localStorage.getItem(POSTER_CACHE_KEY) || '{}')
    const top50ids = ranked.slice(0, 50)
    const top50 = top50ids.map(id => library.find(f => f.id === id)).filter(Boolean)
    const needed = top50.filter(f => !cached[f.id])
    if (needed.length === 0) { setPosters(cached); return }

    const updated = { ...cached }
    const BATCH = 5
    for (let i = 0; i < needed.length; i += BATCH) {
      const batch = needed.slice(i, i + BATCH)
      await Promise.all(batch.map(async (film) => {
        try {
          const res = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(film.title)}&year=${film.year}`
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
  }

  if (loading) return (
    <div className="profile-loading">
      <div className="profile-spinner" />
    </div>
  )

  if (notFound) return (
    <div className="profile-notfound">
      <div className="profile-notfound-icon">🎬</div>
      <h2>User not found</h2>
      <p>No Cinérank profile exists for @{username}</p>
      <Link to="/" className="profile-home-link">Go to Cinérank →</Link>
    </div>
  )

  const library = rankings?.library || []
  const ranked = rankings?.ranked || []
  const top50 = ranked.slice(0, 50).map(id => library.find(f => f.id === id)).filter(Boolean)

  // Stats
  const totalRanked = ranked.length
  const decades = {}
  library.forEach(f => {
    if (f.year) {
      const d = `${Math.floor(f.year / 10) * 10}s`
      decades[d] = (decades[d] || 0) + 1
    }
  })
  const topDecade = Object.entries(decades).sort((a,b) => b[1]-a[1])[0]?.[0] || '—'
  const comparisons = rankings?.comparisons || 0

  // Full rankings with filter
  let entries = ranked.map((id, i) => ({ rank: i+1, film: library.find(f => f.id === id) })).filter(e => e.film)
  if (search) entries = entries.filter(e => e.film.title.toLowerCase().includes(search.toLowerCase()))
  if (sort === 'year_desc') entries.sort((a,b) => (b.film.year||0) - (a.film.year||0))
  else if (sort === 'az') entries.sort((a,b) => a.film.title.localeCompare(b.film.title))

  return (
    <div className="profile">
      <div className="profile-grain" />

      <header className="profile-header">
        <Link to="/" className="profile-logo">CINÉRANK</Link>
      </header>

      <div className="profile-hero">
        <div className="profile-avatar">
          {username[0].toUpperCase()}
        </div>
        <div className="profile-info">
          <h1 className="profile-username">@{profile.username}</h1>
{profile.letterboxd_id && (
  <a 
    href={"https://letterboxd.com/" + profile.letterboxd_id}
    target="_blank"
    rel="noopener noreferrer"
    className="profile-letterboxd"
  >
    ↗ Letterboxd
  </a>
)}        </div>
        <div className="profile-stats">
          <div className="profile-stat">
            <div className="profile-stat-value">{totalRanked}</div>
            <div className="profile-stat-label">Films ranked</div>
          </div>
          <div className="profile-stat">
            <div className="profile-stat-value">{comparisons}</div>
            <div className="profile-stat-label">Comparisons</div>
          </div>
          <div className="profile-stat">
            <div className="profile-stat-value">{topDecade}</div>
            <div className="profile-stat-label">Top decade</div>
          </div>
        </div>
      </div>

      {top50.length > 0 && (
        <div className="profile-section">
          <h2 className="profile-section-title">Top 50</h2>
          <div className="profile-grid">
            {top50.map((film, idx) => {
              const rank = idx + 1
              const poster = posters[film.id]
              return (
                <div key={film.id} className="profile-poster">
                  {poster
                    ? <img src={poster} alt={film.title} />
                    : (
                      <div className="profile-no-poster">
                        <span>🎬</span>
                        <span>{film.title}</span>
                      </div>
                    )
                  }
                  <div className={`profile-rank ${rank <= 3 ? 'gold' : ''}`}>{rank}</div>
                  <div className="profile-poster-hover">
                    <span>{film.title}</span>
                    <span>{film.year}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="profile-section">
        <h2 className="profile-section-title">Full Rankings</h2>
        <div className="profile-filters">
          <input
            className="profile-search"
            type="text"
            placeholder="Search…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select value={sort} onChange={e => setSort(e.target.value)}>
            <option value="rank">Sort: Rank</option>
            <option value="year_desc">Sort: Newest</option>
            <option value="az">Sort: A–Z</option>
          </select>
        </div>
        <div className="profile-list">
          {entries.map(({ rank, film }) => (
            <div key={film.id} className="profile-list-row">
              <span className={`profile-list-rank ${rank <= 3 ? 'gold' : rank <= 10 ? 'silver' : ''}`}>
                {rank}
              </span>
              <span className="profile-list-title">{film.title}</span>
              <span className="profile-list-year">{film.year || '—'}</span>
              <span className="profile-list-rating">{film.rating}★</span>
            </div>
          ))}
        </div>
      </div>

      <footer className="profile-footer">
        <Link to="/signup" className="profile-cta">
          Build your own ranking on Cinérank →
        </Link>
      </footer>
    </div>
  )
}