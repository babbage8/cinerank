import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import './Auth.css'

export default function Signup() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [letterboxdId, setLetterboxdId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError('Username can only contain letters, numbers and underscores')
      return
    }
    setLoading(true)
    try {
      await signUp(username, password, letterboxdId)
      navigate('/onboarding')
    } catch (err) {
      if (err.message?.includes('already')) {
        setError('Username already taken — try another')
      } else {
        setError(err.message || 'Something went wrong')
      }
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      <div className="auth-grain" />
      <div className="auth-box">
        <Link to="/" className="auth-logo">CINÉRANK</Link>
        <h1 className="auth-title">Create your account</h1>
        <p className="auth-sub">Start building your definitive film ranking</p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-field">
            <label>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="yourname"
              required
              autoFocus
            />
            <span className="auth-field-hint">This will be your public URL — cinérank.com/u/yourname</span>
          </div>
          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              required
            />
          </div>
          <div className="auth-field">
            <label>Letterboxd username <span className="optional">optional</span></label>
            <input
              type="text"
              value={letterboxdId}
              onChange={e => setLetterboxdId(e.target.value)}
              placeholder="your-letterboxd-username"
            />
            <span className="auth-field-hint">Links your profile to your Letterboxd page</span>
          </div>
          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <div className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </div>
    </div>
  )
}