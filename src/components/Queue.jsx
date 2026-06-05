import { useRankings } from '../contexts/RankingsContext'
import './Queue.css'

export default function Queue() {
  const { library, ranked } = useRankings()

  const unranked = library.filter(f => !ranked.includes(f.id))
  const rankedFilms = ranked.map(id => library.find(f => f.id === id)).filter(Boolean)

  return (
    <div className="queue">
      <div className="queue-section">
        <div className="queue-section-header">
          <h2 className="queue-section-title">Waiting to be ranked</h2>
          <span className="queue-badge">{unranked.length}</span>
        </div>
        {unranked.length === 0 ? (
          <div className="queue-empty">All films have been ranked. 🎉</div>
        ) : (
          <div className="queue-list">
            {unranked.map((film, i) => (
              <div key={film.id} className="queue-item">
                <span className="queue-position">#{i + 1}</span>
                <span className="queue-title">{film.title}</span>
                <span className="queue-year">{film.year}</span>
                <span className="queue-rating">{film.rating}★</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="queue-section">
        <div className="queue-section-header">
          <h2 className="queue-section-title">Recently ranked</h2>
          <span className="queue-badge">{rankedFilms.length}</span>
        </div>
        <div className="queue-list">
          {rankedFilms.slice(0, 20).map((film, i) => (
            <div key={film.id} className="queue-item ranked">
              <span className="queue-position">#{i + 1}</span>
              <span className="queue-title">{film.title}</span>
              <span className="queue-year">{film.year}</span>
              <span className="queue-rating">{film.rating}★</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}