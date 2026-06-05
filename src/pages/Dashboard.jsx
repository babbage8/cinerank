import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useRankings } from '../contexts/RankingsContext'
import Arena from '../components/Arena'
import Rankings from '../components/Rankings'
import Queue from '../components/Queue'
import Top50 from '../components/Top50'
import AddFilm from '../components/AddFilm'
import './Dashboard.css'

const TABS = [
  { id: 'rank', label: '▶ Rank' },
  { id: 'rankings', label: '◈ Rankings' },
  { id: 'queue', label: '⏳ Queue' },
  { id: 'top50', label: '✦ Top 50' },
  { id: 'add', label: '+ Add Film' },
]

export default function Dashboard() {
  const { profile, signOut } = useAuth()
  const { ranked, library, comparisons, syncing } = useRankings()
  const [tab, setTab] = useState('rank')

  return (
    <div className="dashboard">
      <div className="dashboard-grain" />

      <header className="dashboard-header">
        <div className="dashboard-logo">CINÉRANK</div>
        <div className="dashboard-stats">
          <span>{library.length} films</span>
          <span>{ranked.length} ranked</span>
          <span>{comparisons} comparisons</span>
          {syncing && <span className="syncing-dot">↑ saving</span>}
        </div>
        <div className="dashboard-user">
          <a href={`/u/${profile?.username}`} className="dashboard-profile-link">
            @{profile?.username}
          </a>
          <button className="dashboard-signout" onClick={signOut}>Log out</button>
        </div>
      </header>

      <nav className="dashboard-nav">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`dashboard-nav-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="dashboard-main">
        {tab === 'rank' && <Arena />}
        {tab === 'rankings' && <Rankings />}
        {tab === 'queue' && <Queue />}
        {tab === 'top50' && <Top50 />}
        {tab === 'add' && <AddFilm onAdded={() => setTab('rank')} />}
      </main>
    </div>
  )
}