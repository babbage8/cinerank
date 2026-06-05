import { useState, useEffect } from 'react'
import { useRankings } from '../contexts/RankingsContext'
import './Rankings.css'

const TMDB_KEY = import.meta.env.VITE_TMDB_API_KEY
const META_KEY = 'cinerank_movie_meta_v1'

export default function Rankings() {
  const { ranked, library, rerankFilm, getMovie } = useRankings()
  const [search, setSearch] = useState('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [decadeFilter, setDecadeFilter] = useState('')
  const [genreFilter, setGenreFilter] = useState('')
  const [directorFilter, setDirectorFilter] = useState('')
  const [sort, setSort] = useState('rank')
  const [page, setPage] = useState(1)
  const [meta, setMeta] = useState({})
  const [metaStatus, setMetaStatus] = useState('idle')
  const PER_PAGE = 50

  useEffect(() => {
    loadMeta()
  }, [])

  async function loadMeta() {
    try {
      const cached = localStorage.getItem(META_KEY)
      if (cached) {
        const parsed = JSON.parse(cached)
        if (Object.keys(parsed).length >= ranked.length * 0.8) {
          setMeta(parsed)
          return
        }
      }
    } catch(e) {}
    fetchMeta()
  }

  async function fetchMeta() {
    setMetaStatus('loading')
    const needed = library.filter(f => !meta[f.id])
    const newMeta = { ...meta }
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
          if (hit) {
            const detailRes = await fetch(
              `https://api.themoviedb.org/3/movie/${hit.id}?api_key=${TMDB_KEY}&append_to_response=credits`
            )
            const detail = await detailRes.json()
            const director = detail.credits?.crew?.find(c => c.job === 'Director')?.name
            const genre = detail.genres?.[0]?.name
            newMeta[film.id] = { genre: genre || 'Unknown', director: director || 'Unknown' }
          }
        } catch(e) {}
      }))
      if (i % 25 === 0) {
        try { localStorage.setItem(META_KEY, JSON.stringify(newMeta)) } catch(e) {}
      }
    }

    setMeta(newMeta)
    try { localStorage.setItem(META_KEY, JSON.stringify(newMeta)) } catch(e) {}
    setMetaStatus('done')
    setTimeout(() => setMetaStatus('idle'), 3000)
  }

  // Build decades from library
  const decades = [...new Set(library.map(f => f.year ? Math.floor(f.year / 10) * 10 : null).filter(Boolean))].sort((a,b) => b - a)

  // Build genres and directors from meta
  const genres = [...new Set(Object.values(meta).map(m => m.genre).filter(g => g && g !== 'Unknown'))].sort()
  const directorCount = {}
  library.forEach(f => {
    const d = meta[f.id]?.director
    if (d && d !== 'Unknown') directorCount[d] = (directorCount[d] || 0) + 1
  })
  const directors = Object.keys(directorCount).filter(d => directorCount[d] >= 2).sort()

  // Filter and sort
  let entries = ranked.map((id, i) => ({ rank: i + 1, film: getMovie(id), id })).filter(e => e.film)

  if (search) entries = entries.filter(e => e.film.title.toLowerCase().includes(search.toLowerCase()) || String(e.film.year).includes(search))
  if (ratingFilter) entries = entries.filter(e => String(e.film.rating) === ratingFilter)
  if (decadeFilter) entries = entries.filter(e => e.film.year && Math.floor(e.film.year / 10) * 10 === parseInt(decadeFilter))
  if (genreFilter) entries = entries.filter(e => meta[e.id]?.genre === genreFilter)
  if (directorFilter) entries = entries.filter(e => meta[e.id]?.director === directorFilter)

  if (sort === 'year_desc') entries.sort((a,b) => (b.film.year||0) - (a.film.year||0))
  else if (sort === 'year_asc') entries.sort((a,b) => (a.film.year||0) - (b.film.year||0))
  else if (sort === 'rating_desc') entries.sort((a,b) => b.film.rating - a.film.rating)
  else if (sort === 'az') entries.sort((a,b) => a.film.title.localeCompare(b.film.title))

  const totalPages = Math.ceil(entries.length / PER_PAGE)
  const paginated = entries.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  function resetFilters() {
    setSearch(''); setRatingFilter(''); setDecadeFilter('')
    setGenreFilter(''); setDirectorFilter(''); setSort('rank'); setPage(1)
  }

  const hasFilters = search || ratingFilter || decadeFilter || genreFilter || directorFilter

  return (
    <div className="rankings">
      {metaStatus === 'loading' && (
        <div className="meta-banner">
          <span className="meta-dot" />
          Fetching genre &amp; director data from TMDB…
        </div>
      )}
      {metaStatus === 'done' && (
        <div className="meta-banner done">✓ Metadata loaded</div>
      )}

      <div className="rankings-filters">
        <input
          className="rankings-search"
          type="text"
          placeholder="Search films…"
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }}
        />
        <select value={ratingFilter} onChange={e => { setRatingFilter(e.target.value); setPage(1) }}>
          <option value="">All ratings</option>
          <option value="5">★★★★★</option>
          <option value="4.5">★★★★½</option>
          <option value="4">★★★★</option>
          <option value="3.5">★★★½</option>
          <option value="3">★★★</option>
        </select>
        <select value={decadeFilter} onChange={e => { setDecadeFilter(e.target.value); setPage(1) }}>
          <option value="">All decades</option>
          {decades.map(d => <option key={d} value={d}>{d}s</option>)}
        </select>
        <select value={genreFilter} onChange={e => { setGenreFilter(e.target.value); setPage(1) }} disabled={genres.length === 0}>
          <option value="">All genres</option>
          {genres.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
        <select value={directorFilter} onChange={e => { setDirectorFilter(e.target.value); setPage(1) }} disabled={directors.length === 0}>
          <option value="">All directors</option>
          {directors.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={sort} onChange={e => { setSort(e.target.value); setPage(1) }}>
          <option value="rank">Sort: Rank</option>
          <option value="year_desc">Sort: Newest</option>
          <option value="year_asc">Sort: Oldest</option>
          <option value="rating_desc">Sort: Rating ↓</option>
          <option value="az">Sort: A–Z</option>
        </select>
        {hasFilters && (
          <button className="rankings-clear" onClick={resetFilters}>✕ Clear</button>
        )}
      </div>

      <div className="rankings-count">{entries.length} films</div>

      <div className="rankings-table">
        <div className="rankings-thead">
          <span>Rank</span>
          <span>Title</span>
          <span>Year</span>
          <span>Rating</span>
          <span>Actions</span>
        </div>
        {paginated.map(({ rank, film, id }) => {
          const filmMeta = meta[id]
          return (
            <div key={id} className="rankings-row">
              <span className={`rank-num ${rank <= 3 ? 'gold' : rank <= 10 ? 'silver' : ''}`}>
                {rank}
              </span>
              <span className="rank-title">
                {film.letterboxd_uri
                  ? <a href={film.letterboxd_uri} target="_blank" rel="noopener noreferrer">{film.title}</a>
                  : film.title
                }
                {filmMeta && filmMeta.director !== 'Unknown' && (
                  <span className="rank-meta">{filmMeta.director} · {filmMeta.genre}</span>
                )}
              </span>
              <span className="rank-year">{film.year || '—'}</span>
              <span className="rank-rating">{film.rating}</span>
              <span className="rank-actions">
                <button onClick={() => rerankFilm(id)}>↺ Re-rank</button>
              </span>
            </div>
          )
        })}
      </div>

      {totalPages > 1 && (
        <div className="rankings-pagination">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span>{page} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next →</button>
        </div>
      )}
    </div>
  )
}