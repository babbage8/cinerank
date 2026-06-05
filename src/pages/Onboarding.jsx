import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Papa from 'papaparse'
import { useRankings } from '../contexts/RankingsContext'
import './Onboarding.css'

const STEPS = ['import', 'guide', 'ready']

export default function Onboarding() {
  const { importFilms } = useRankings()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [films, setFilms] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [importCount, setImportCount] = useState(0)

  function handleCSV(e) {
    const file = e.target.files[0]
    if (!file) return
    setError('')
    Papa.parse(file, {
      header: true,
      complete: (results) => {
        const parsed = results.data
          .filter(row => row.Name && row.Rating)
          .map(row => ({
            id: `${row.Name}-${row.Year}-${Math.random().toString(36).slice(2,6)}`,
            title: row.Name,
            year: parseInt(row.Year) || null,
            rating: parseFloat(row.Rating) || 0,
            letterboxd_uri: row['Letterboxd URI'] || ''
          }))
        if (parsed.length === 0) {
          setError('No rated films found in this file. Make sure you uploaded your Letterboxd ratings export.')
          return
        }
        setFilms(parsed)
        setImportCount(parsed.length)
        setStep(1)
      },
      error: () => setError('Could not read the file. Please try again.')
    })
  }

  async function handleFinish() {
    setLoading(true)
    await importFilms(films)
    navigate('/dashboard')
  }

  return (
    <div className="onboarding">
      <div className="onboarding-grain" />
      <div className="onboarding-logo">CINÉRANK</div>

      <div className="onboarding-box">
        <div className="onboarding-steps">
          {STEPS.map((s, i) => (
            <div key={s} className={`onboarding-step-dot ${i <= step ? 'active' : ''}`} />
          ))}
        </div>

        {step === 0 && (
          <div className="onboarding-content">
            <h1 className="onboarding-title">Import your Letterboxd list</h1>
            <p className="onboarding-desc">
              Letterboxd lets you export all your ratings as a CSV file. Here's how to get it:
            </p>
            <div className="onboarding-instructions">
              <div className="instruction-step">
                <span className="instruction-num">1</span>
                <span>Go to <strong>letterboxd.com</strong> and log in</span>
              </div>
              <div className="instruction-step">
                <span className="instruction-num">2</span>
                <span>Click your profile icon → <strong>Settings</strong></span>
              </div>
              <div className="instruction-step">
                <span className="instruction-num">3</span>
                <span>Scroll to <strong>Import & Export</strong> → click <strong>Export your data</strong></span>
              </div>
              <div className="instruction-step">
                <span className="instruction-num">4</span>
                <span>You'll get a zip file — open it and find <strong>ratings.csv</strong></span>
              </div>
              <div className="instruction-step">
                <span className="instruction-num">5</span>
                <span>Upload that file below</span>
              </div>
            </div>

            {error && <div className="onboarding-error">{error}</div>}

            <label className="upload-area">
              <input type="file" accept=".csv" onChange={handleCSV} hidden />
              <div className="upload-icon">📁</div>
              <div className="upload-label">Click to upload ratings.csv</div>
              <div className="upload-hint">or drag and drop</div>
            </label>

            <button
              className="onboarding-skip"
              onClick={() => setStep(1)}
            >
              Skip for now — I'll add films manually
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="onboarding-content">
            <h1 className="onboarding-title">How ranking works</h1>
            {importCount > 0 && (
              <div className="onboarding-success">
                ✓ {importCount} films imported successfully
              </div>
            )}
            <p className="onboarding-desc">
              Cinérank uses head-to-head comparisons to find the right position for each film.
            </p>
            <div className="guide-cards">
              <div className="guide-card">
                <div className="guide-icon">⚔️</div>
                <div className="guide-card-title">Two films at a time</div>
                <div className="guide-card-desc">You'll always be choosing between just two films — the one being ranked, and a checkpoint from your existing list.</div>
              </div>
              <div className="guide-card">
                <div className="guide-icon">⌨️</div>
                <div className="guide-card-title">Keyboard shortcuts</div>
                <div className="guide-card-desc">Use ← and → arrow keys to pick quickly, or click the buttons. Press Z to undo your last choice.</div>
              </div>
              <div className="guide-card">
                <div className="guide-icon">📈</div>
                <div className="guide-card-title">It gets smarter</div>
                <div className="guide-card-desc">Each comparison narrows down the position. Most films are placed in 10–15 comparisons — not hundreds.</div>
              </div>
              <div className="guide-card">
                <div className="guide-icon">🔁</div>
                <div className="guide-card-title">Change your mind</div>
                <div className="guide-card-desc">You can re-rank any film at any time from your rankings view. Nothing is permanent.</div>
              </div>
            </div>
            <button className="onboarding-btn" onClick={() => setStep(2)}>
              Got it →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="onboarding-content onboarding-ready">
            <div className="ready-icon">🎬</div>
            <h1 className="onboarding-title">You're ready to rank</h1>
            <p className="onboarding-desc">
              {importCount > 0
                ? `${importCount} films are loaded and pre-sorted by your ratings. Time to find out where they really sit.`
                : `Start by adding films manually from your dashboard. Your list grows with every session.`
              }
            </p>
            <button
              className="onboarding-btn"
              onClick={handleFinish}
              disabled={loading}
            >
              {loading ? 'Setting up…' : 'Start ranking →'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}