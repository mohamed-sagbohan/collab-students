import { PageHeader } from '../../components/ui/PageHeader'
import { useState, useEffect, useRef, useId } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { Save, Eye, Code2, Video, Bold, Italic, List, ListOrdered, Heading2, Heading3, Link2, Quote, Info } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import { sanitizeLessonHtml } from '../../lib/sanitizeHtml'
import { Skeleton } from '../../components/Skeleton'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/Toast'
import { Breadcrumb } from '../../components/ui/Breadcrumb'
import { inputClasses } from '../../components/ui/Input'
import { cn } from '../../lib/utils'
import { FORM_QUERY, refreshCourses } from '../../lib/queries'
import { LoadError } from '../../components/ui/LoadError'

function extractVideoId(url) {
  const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)
  return m?.[1] ?? null
}

function insertWrap(taRef, setContent, before, after = '') {
  const ta = taRef.current
  if (!ta) return
  const s = ta.selectionStart
  const e = ta.selectionEnd
  const selected = ta.value.slice(s, e)
  const newVal = ta.value.slice(0, s) + before + selected + after + ta.value.slice(e)
  setContent(newVal)
  setTimeout(() => {
    ta.focus()
    ta.setSelectionRange(s + before.length, s + before.length + selected.length)
  }, 0)
}

function insertLink(taRef, setContent) {
  const url = window.prompt('URL du lien :', 'https://')
  if (!url?.trim()) return
  insertWrap(taRef, setContent, `<a href="${url.trim()}" target="_blank" rel="noopener noreferrer">`, '</a>')
}

const TOOL_GROUPS = [
  [
    { Icon: Heading2, title: 'Titre 2', before: '\n<h2>', after: '</h2>\n' },
    { Icon: Heading3, title: 'Titre 3', before: '\n<h3>', after: '</h3>\n' },
  ],
  [
    { Icon: Bold,   title: 'Gras',     before: '<strong>', after: '</strong>' },
    { Icon: Italic, title: 'Italique', before: '<em>',     after: '</em>' },
  ],
  [
    { Icon: List,        title: 'Liste à puces',   before: '\n<ul>\n  <li>', after: '</li>\n</ul>\n' },
    { Icon: ListOrdered, title: 'Liste numérotée', before: '\n<ol>\n  <li>', after: '</li>\n</ol>\n' },
  ],
  [
    { Icon: Code2, title: 'Code inline', before: '<code>', after: '</code>' },
    { Icon: Quote, title: 'Citation',    before: '\n<blockquote>\n  ', after: '\n</blockquote>\n' },
    // Encadré pédagogique — variantes : callout-info / callout-success / callout-warning / callout-danger
    { Icon: Info,  title: 'Encadré',     before: '\n<div class="callout callout-info">\n  <p>', after: '</p>\n</div>\n' },
  ],
]

const TABS = [
  { id: 'edit', label: 'Éditer' },
  { id: 'preview', label: 'Aperçu', icon: Eye },
]

export default function LessonEditor() {
  const { courseId, lessonId } = useParams()
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const isNew = lessonId === 'nouveau'
  const isAdmin = profile?.role === 'admin'
  const base = isAdmin ? '/admin/editeur' : '/formateur/editeur'

  const taRef = useRef(null)
  const titleId = useId()
  const orderId = useId()
  const [tab, setTab]       = useState('edit')  // edit | preview
  const [title, setTitle]   = useState('')
  const [content, setContent] = useState('<p>\n\n</p>')
  const [order, setOrder]   = useState(1)
  const [ytInput, setYtInput] = useState('')
  const [showYt, setShowYt] = useState(false)
  const [saved, setSaved]   = useState(false)

  // Chargement leçon existante
  const { data: lessonData, isError, refetch, isFetching } = useQuery({
    ...FORM_QUERY,
    queryKey: ['editor-lesson', lessonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('lessons')
        .select('id, title, content, order_index')
        .eq('id', lessonId)
        .single()
      if (error) throw error
      return data
    },
    enabled: !isNew,
  })

  useEffect(() => {
    if (lessonData) {
      setTitle(lessonData.title ?? '')
      setContent(lessonData.content ?? '')
      setOrder(lessonData.order_index ?? 1)
    }
  }, [lessonData])

  // Auto order_index pour une nouvelle leçon
  useEffect(() => {
    if (!isNew) return
    supabase
      .from('lessons')
      .select('order_index')
      .eq('course_id', courseId)
      .order('order_index', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        setOrder((data?.[0]?.order_index ?? 0) + 1)
      })
      .catch((err) => {
        // L'ordre reste à sa valeur par défaut ; le champ est éditable.
        console.warn('Ordre automatique de la leçon :', err?.message ?? err)
      })
  }, [isNew, courseId])

  const saveLesson = useMutation({
    mutationFn: async () => {
      if (isNew) {
        const { error } = await supabase.from('lessons').insert({
          course_id: courseId,
          title: title.trim(),
          content,
          order_index: order,
        })
        if (error) throw error
      } else {
        const { error } = await supabase.from('lessons').update({ title: title.trim(), content, order_index: order }).eq('id', lessonId)
        if (error) throw error
      }
    },
    onSuccess: () => {
      refreshCourses(queryClient)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      toast.success(isNew ? 'Leçon créée.' : 'Leçon enregistrée.')
      if (isNew) navigate(`${base}/${courseId}`, { replace: true })
    },
    onError: () => toast.error("Impossible d'enregistrer la leçon. Réessayez."),
  })

  function insertVideo() {
    const id = extractVideoId(ytInput)
    if (!id) {
      toast.error('Lien YouTube non reconnu. Collez l’adresse complète de la vidéo.')
      return
    }
    const embed = `\n<div class="video-embed">\n  <iframe src="https://www.youtube-nocookie.com/embed/${id}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>\n</div>\n`
    insertWrap(taRef, setContent, embed)
    setYtInput('')
    setShowYt(false)
  }

  const orderValid = Number.isInteger(order) && order > 0

  // Sans le texte de la leçon, un éditeur vide écraserait l'existant.
  if (!isNew && !lessonData && isError) {
    return (
      <div className="max-w-3xl">
        <LoadError what="cette leçon" onRetry={refetch} retrying={isFetching} />
      </div>
    )
  }
  if (!isNew && !lessonData) {
    return (
      <div className="max-w-3xl space-y-4">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl">
      <Breadcrumb
        items={[
          { label: isAdmin ? 'Tous les cours' : 'Mes cours', to: base },
          { label: 'Cours', to: `${base}/${courseId}` },
          { label: isNew ? 'Nouvelle leçon' : title || 'Leçon' },
        ]}
      />

      <PageHeader title={isNew ? 'Nouvelle leçon' : 'Modifier la leçon'} scene="document" />

      {/* Métadonnées */}
      <div className="panel mb-8 grid gap-5 p-4 sm:grid-cols-3 sm:p-6">
        <div className="sm:col-span-2">
          <label htmlFor={titleId} className="mb-1.5 block text-sm font-medium text-foreground">
            Titre de la leçon *
          </label>
          <input
            id={titleId}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="ex : Les bases du clavier"
            className={inputClasses}
          />
        </div>
        <div>
          <label htmlFor={orderId} className="mb-1.5 block text-sm font-medium text-foreground">
            Ordre
          </label>
          <input
            id={orderId}
            type="number"
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            min={1}
            step={1}
            aria-invalid={!orderValid}
            className={cn(inputClasses, 'tabular-nums')}
          />
        </div>
      </div>

      {/* Éditeur de contenu */}
      <div className="panel mb-6 overflow-hidden">
        {/* Tabs + toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2">
          {/* Tabs */}
          <div className="flex gap-5" role="tablist" aria-label="Mode d’édition">
            {TABS.map(({ id, label, icon: Icon }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={cn(
                    '-mb-2 inline-flex min-h-11 items-center gap-1.5 border-b-2 pt-1 text-sm transition-colors',
                    active
                      ? 'border-foreground font-medium text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {Icon && <Icon className="h-4 w-4" aria-hidden="true" />}
                  {label}
                </button>
              )
            })}
          </div>

          {/* Toolbar formatage */}
          {tab === 'edit' && (
            <div className="flex flex-wrap items-center gap-0.5">
              {TOOL_GROUPS.map((group, gi) => (
                <div key={gi} className="flex items-center gap-0.5">
                  {gi > 0 && <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />}
                  {group.map(({ Icon, title: t, before, after }) => (
                    <button
                      key={t}
                      type="button"
                      title={t}
                      aria-label={t}
                      onClick={() => insertWrap(taRef, setContent, before, after)}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              ))}

              <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

              {/* Bouton Lien */}
              <button
                type="button"
                title="Insérer un lien"
                aria-label="Insérer un lien"
                onClick={() => insertLink(taRef, setContent)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Link2 className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

              {/* Bouton YouTube */}
              <button
                type="button"
                title="Insérer une vidéo YouTube"
                aria-label="Insérer une vidéo YouTube"
                aria-pressed={showYt}
                onClick={() => setShowYt((v) => !v)}
                className={cn(
                  'inline-flex h-11 items-center gap-1.5 rounded-md px-2 text-sm transition-colors',
                  showYt
                    ? 'bg-muted font-medium text-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Vidéo</span>
              </button>
            </div>
          )}
        </div>

        {/* YouTube helper */}
        {tab === 'edit' && showYt && (
          <div className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2.5">
            <Video className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              type="text"
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && insertVideo()}
              placeholder="Collez l’URL YouTube ici (ex : https://www.youtube.com/watch?v=…)"
              aria-label="URL de la vidéo YouTube"
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={insertVideo}
              disabled={!ytInput.trim()}
            >
              Insérer
            </Button>
          </div>
        )}

        {/* Zone d'édition */}
        {tab === 'edit' ? (
          <textarea
            ref={taRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="<h2>Introduction</h2>&#10;<p>Contenu de la leçon en HTML…</p>"
            rows={20}
            spellCheck={false}
            aria-label="Contenu de la leçon en HTML"
            className="w-full resize-none bg-card px-5 py-4 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
          />
        ) : (
          <div
            className="lesson-content px-5 py-6 sm:px-8"
            dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(content) || '<p class="text-muted-foreground italic">Aucun contenu à prévisualiser.</p>' }}
          />
        )}
      </div>

      {/* Sauvegarde */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => saveLesson.mutate()}
          disabled={!title.trim() || !orderValid}
          loading={saveLesson.isPending}
        >
          {!saveLesson.isPending && <Save className="h-4 w-4" aria-hidden="true" />}
          {saveLesson.isPending ? 'Enregistrement…' : saved ? 'Enregistrée' : 'Enregistrer la leçon'}
        </Button>
        {saved && (
          <span role="status" className="text-sm text-muted-foreground">
            Modifications enregistrées.
          </span>
        )}
        {saveLesson.isError && (
          <p role="alert" className="text-sm text-destructive">
            Erreur : {saveLesson.error?.message}
          </p>
        )}
      </div>
    </div>
  )
}
