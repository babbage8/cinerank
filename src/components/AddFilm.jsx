import { useState } from 'react'
import { useRankings } from '../contexts/RankingsContext'
import './AddFilm.css'

export default function AddFilm({ onAdded }) {
  const { addFilm } = useRankings()
  const [title, setTitle] = useState('')
  const [year, setYear] = useState('')
  const [rating, setRating] = useState('')
  const [letterboxdUri, setLetterboxdUri] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!title.trim()) { setError('Title is required'); return }
    setLoading(true)

    const film = {
      id: `${title.trim()}-${year}-${Math.random().toString(36).slice(2,6)}`,
      title: title.trim(),
      year: parseInt(year) || null,
      rating: parseFloat(rating) || 0,
      letterboxd_uri: letterboxdUri.trim() || ''
    }

    const added = await addFilm(film)
    if (added) {
      setSuccess(`"${film.title}" added and queued for ranking`)
      setTitle(''); setYear(''); setRating(''); setLetterboxdUri('')
      setTimeout(() => { onAdded?.() }, 1500)
    } else {
      setError('This film is already in your library')
    }
    setLoading(false)
  }

  return (
    <div className="add-film">
      <div className="add-film-header">
        <h2 className="add-film-title">Add a film</h2>
        <p className="add-film-desc">Manually add a film to your library. It'll be queued for ranking immediately.</p>
      </div>

      {error && <div className="add-film-error">{error}</div>}
      {success && <div className="add-film-success">{success}</div>}

      <form className="add-film-form" onSubmit={handleSubmit}>
        <div className="add-film-field">
          <label>Title *</label>
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Parasite"
            autoFocus
          />
        </div>
        <div className="add-film-row">
          <div className="add-film-field">
            <label>Year</label>
            <input
              type="number"
              value={year}
              onChange={e => setYear(e.target.value)}
              placeholder="e.g. 2019"
              min="1888"
              max="2099"
            />
          </div>
          <div className="add-film-field">
            <label>Your rating</label>
            <select value={rating} onChange={e => setRating(e.target.value)}>
              <option value="">No rating</option>
              <option value="5">★★★★★ (5.0)</option>
              <option value="4.5">★★★★½ (4.5)</option>
              <option value="4">★★★★ (4.0)</option>
              <option value="3.5">★★★½ (3.5)</option>
              <option value="3">★★★ (3.0)</option>
              <option value="2.5">★★½ (2.5)</option>
              <option value="2">★★ (2.0)</option>
              <option value="1.5">★½ (1.5)</option>
              <option value="1">★ (1.0)</option>
              <option value="0.5">½ (0.5)</option>
            </select>
          </div>
        </div>
        <div className="add-film-field">
          <label>Letterboxd URI <span className="optional">optional</span></label>
          <input
            type="url"
            value={letterboxdUri}
            onChange={e => setLetterboxdUri(e.target.value)}
            placeholder="https://letterboxd.com/film/parasite-2019/"
          />
        </div>
        <button className="add-film-btn" type="submit" disabled={loading}>
          {loading ? 'Adding…' : '+ Add to library'}
        </button>
      </form>
    </div>
  )
}