import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const RankingsContext = createContext({})

export function RankingsProvider({ children }) {
  const { user } = useAuth()
  const [library, setLibrary] = useState([])
  const [ranked, setRanked] = useState([])
  const [comparisons, setComparisons] = useState(0)
  const [session, setSession] = useState(null) // mid-comparison state
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (user) loadRankings()
    else { setLoading(false) }
  }, [user])

  async function loadRankings() {
    setLoading(true)
    const { data } = await supabase
      .from('rankings')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (data) {
      setLibrary(data.library || [])
      setRanked(data.ranked || [])
      setComparisons(data.comparisons || 0)
      setSession(data.current_session || null)
    }
    setLoading(false)
  }

  const syncToDB = useCallback(async (newRanked, newLibrary, newComparisons, newSession) => {
    if (!user) return
    setSyncing(true)
    const payload = {
      user_id: user.id,
      ranked: newRanked,
      library: newLibrary,
      comparisons: newComparisons,
      current_session: newSession,
      updated_at: new Date().toISOString()
    }
    await supabase.from('rankings').upsert(payload, { onConflict: 'user_id' })
    setSyncing(false)
  }, [user])

  async function importFilms(films) {
    // films = [{ id, title, year, rating, letterboxd_uri }]
    // Merge with existing library, skip duplicates
    const existingIds = new Set(library.map(f => f.id))
    const newFilms = films.filter(f => !existingIds.has(f.id))
    const updatedLibrary = [...library, ...newFilms]
    setLibrary(updatedLibrary)

    // Pre-sort by rating tier for better starting order
    const unrankedNew = newFilms.map(f => f.id)
    const newRanked = presortByRating(unrankedNew, updatedLibrary, ranked)
    setRanked(newRanked)
    await syncToDB(newRanked, updatedLibrary, comparisons, session)
    return newFilms.length
  }

  function presortByRating(unrankedIds, lib, existingRanked) {
    const filmMap = new Map(lib.map(f => [f.id, f]))
    // Group by rating
    const tiers = {}
    unrankedIds.forEach(id => {
      const film = filmMap.get(id)
      const rating = film?.rating || 0
      if (!tiers[rating]) tiers[rating] = []
      tiers[rating].push(id)
    })
    // Shuffle within each tier
    Object.keys(tiers).forEach(r => {
      tiers[r].sort(() => Math.random() - 0.5)
    })
    // Sort tiers highest first, flatten
    const sorted = Object.keys(tiers)
      .sort((a, b) => b - a)
      .flatMap(r => tiers[r])

    // Merge: insert new films into existing ranked list by rating position
    const result = [...existingRanked]
    sorted.forEach(id => {
      if (!result.includes(id)) result.push(id)
    })
    return result
  }

  async function saveComparison(newRanked, newSession, incrementComparisons = true) {
    const newCount = incrementComparisons ? comparisons + 1 : comparisons
    setRanked(newRanked)
    setSession(newSession)
    setComparisons(newCount)
    await syncToDB(newRanked, library, newCount, newSession)
  }

  async function addFilm(film) {
    const exists = library.find(f => f.id === film.id)
    if (exists) return false
    const updatedLibrary = [...library, film]
    const updatedRanked = [...ranked, film.id]
    setLibrary(updatedLibrary)
    setRanked(updatedRanked)
    await syncToDB(updatedRanked, updatedLibrary, comparisons, session)
    return true
  }

  async function rerankFilm(filmId) {
    const newRanked = ranked.filter(id => id !== filmId)
    const newRankedWithFilm = [...newRanked, filmId]
    const newSession = null
    setRanked(newRankedWithFilm)
    setSession(newSession)
    await syncToDB(newRankedWithFilm, library, comparisons, newSession)
  }

  function getMovie(id) {
    return library.find(f => f.id === id) || null
  }

  function getUnrankedCount() {
    return library.filter(f => !ranked.includes(f.id)).length
  }

  return (
    <RankingsContext.Provider value={{
      library, ranked, comparisons, session, loading, syncing,
      importFilms, saveComparison, addFilm, rerankFilm, getMovie,
      getUnrankedCount, loadRankings
    }}>
      {children}
    </RankingsContext.Provider>
  )
}

export const useRankings = () => useContext(RankingsContext)