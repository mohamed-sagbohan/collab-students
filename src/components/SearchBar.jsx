import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router'
import { Search, BookOpen, FileText, X } from 'lucide-react'
import { supabase } from '../lib/supabase'

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export default function SearchBar() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState(null)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const debouncedQuery = useDebounce(query, 280)
  const containerRef = useRef(null)
  const inputRef = useRef(null)
  const navigate = useNavigate()

  // Fermer si clic extérieur
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Recherche. Une réponse arrivée après une nouvelle saisie est ignorée.
  useEffect(() => {
    const term = debouncedQuery.trim()
    setFailed(false)
    if (!term) { setResults(null); return }

    let stale = false
    const like = `%${term.replace(/\*/g, '').replace(/[\\%_]/g, '\\$&')}%`
    // Entre guillemets : une virgule ou une parenthèse casserait la requête.
    const quoted = `"${like.replace(/[\\"]/g, '\\$&')}"`

    Promise.all([
      supabase
        .from('courses')
        .select('id, title, description')
        .or(`title.ilike.${quoted},description.ilike.${quoted}`)
        .eq('published', true)
        .limit(4),
      supabase
        .from('lessons')
        .select('id, title, course_id, courses:course_id(title)')
        .ilike('title', like)
        .limit(5),
    ]).then(([courses, lessons]) => {
      if (courses.error || lessons.error) throw courses.error ?? lessons.error
      if (!stale) setResults({ term, courses: courses.data, lessons: lessons.data })
    }).catch((err) => {
      console.warn('Recherche :', err?.message ?? err)
      if (!stale) setFailed(true)
    })
    return () => { stale = true }
  }, [debouncedQuery])

  const go = useCallback((path) => {
    setOpen(false)
    setQuery('')
    setResults(null)
    navigate(path)
  }, [navigate])

  const loading = !failed && results?.term !== query.trim()
  const hasResults = results && (results.courses.length > 0 || results.lessons.length > 0)
  const showDropdown = open && query.trim().length > 0

  return (
    <div ref={containerRef} className="relative w-full max-w-sm">
      {/* Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          aria-label="Rechercher un cours ou une leçon"
          placeholder="Rechercher un cours, une leçon…"
          className="h-11 w-full rounded-lg border border-border bg-card pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-primary focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => { setQuery(''); setResults(null); inputRef.current?.focus() }}
            aria-label="Effacer la recherche"
            className="absolute right-0.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div className="enter-fade absolute left-0 right-0 top-full z-50 mt-2 max-h-80 overflow-y-auto rounded-lg border border-border bg-card shadow-card">
          {loading && (
            <div className="px-4 py-3 text-sm text-muted-foreground">Recherche…</div>
          )}

          {failed && (
            <div className="px-4 py-5 text-center text-sm text-foreground">
              Recherche impossible. Vérifiez votre connexion.
            </div>
          )}

          {!loading && !failed && !hasResults && (
            <div className="px-4 py-5 text-center">
              <p className="text-sm font-medium text-foreground">Aucun résultat</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Essayez un autre mot-clé.</p>
            </div>
          )}

          {!loading && !failed && hasResults && (
            <>
              {results.courses.length > 0 && (
                <div>
                  <p className="px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground">
                    Cours
                  </p>
                  {results.courses.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => go(`/cours/${c.id}`)}
                      className="flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                        <BookOpen className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">{c.title}</span>
                        {c.description && (
                          <span className="block truncate text-xs text-muted-foreground">{c.description}</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {results.lessons.length > 0 && (
                <div className={results.courses.length > 0 ? 'border-t border-border' : ''}>
                  <p className="px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground">
                    Leçons
                  </p>
                  {results.lessons.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => go(`/cours/${l.course_id}/lecons/${l.id}`)}
                      className="flex min-h-11 w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                        <FileText className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">{l.title}</span>
                        {l.courses?.title && (
                          <span className="block truncate text-xs text-muted-foreground">{l.courses.title}</span>
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
