import { Link, useNavigate } from 'react-router-dom'
import { CURATED_LISTS, LIST_CATEGORIES } from '../data/lists'
import './Landing.css'

export default function Landing() {
  const navigate = useNavigate()

  const grouped = Object.entries(LIST_CATEGORIES).map(([key, label]) => ({
    key,
    label,
    lists: CURATED_LISTS.filter(l => l.category === key)
  }))

  return (
    <div className="landing">
      <div className="landing-grain" />
      <nav className="landing-nav">
        <div className="landing-logo">CINÉRANK</div>
        <div className="landing-nav-links">
          <Link to="/login">Log in</Link>
          <Link to="/signup" className="btn-gold">Get started</Link>
        </div>
      </nav>

      <div className="landing-hero">
        <div className="landing-hero-tag">For film obsessives</div>
        <h1 className="landing-title">
          Your films.<br />Ranked. For real.
        </h1>
        <p className="landing-sub">
          Star ratings tell you how much you liked a film.<br />
          Cinérank tells you where it actually sits — against everything else you've ever seen.
        </p>
        <div className="landing-cta">
          <Link to="/signup" className="btn-gold-large">Start ranking free</Link>
          <span className="landing-cta-sub">Import your Letterboxd list in seconds</span>
        </div>
      </div>

      <div className="landing-try">
        <div className="landing-try-header">
          <h2 className="landing-try-title">Try it now</h2>
          <p className="landing-try-sub">No account needed. Pick a list and start ranking immediately.</p>
        </div>

        {grouped.map(({ key, label, lists }) => (
          <div key={key} className="landing-category">
            <div className="landing-category-label">{label}</div>
            <div className="landing-list-grid">
              {lists.map(list => (
                <div
                  key={list.id}
                  className="landing-list-card"
                  onClick={() => navigate('/try/' + list.id)}
                >
                  <div className="landing-list-card-title">{list.title}</div>
                  <div className="landing-list-card-desc">{list.description}</div>
                  <div className="landing-list-card-count">{list.films.length} films</div>
                  <div className="landing-list-card-cta">Rank this list →</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="landing-how">
        <h2 className="landing-how-title">How it works</h2>
        <div className="landing-steps">
          <div className="landing-step">
            <div className="step-num">01</div>
            <div className="step-title">Import from Letterboxd</div>
            <div className="step-desc">Export your watched list as a CSV and upload it. Your films are pre-sorted by rating so you hit the ground running.</div>
          </div>
          <div className="landing-step">
            <div className="step-num">02</div>
            <div className="step-title">Head-to-head comparisons</div>
            <div className="step-desc">We pit two films against each other. You pick the one you prefer. Repeat. The algorithm finds the right position in far fewer rounds than you'd expect.</div>
          </div>
          <div className="landing-step">
            <div className="step-num">03</div>
            <div className="step-title">Your definitive list</div>
            <div className="step-desc">The result is a true ranked order — not vibes, not star ratings, but an actual hierarchy of every film you've seen.</div>
          </div>
        </div>
      </div>

      <div className="landing-footer">
        <div className="landing-logo-sm">CINÉRANK</div>
        <div className="landing-footer-sub">Built for people who take film seriously.</div>
      </div>
    </div>
  )
}