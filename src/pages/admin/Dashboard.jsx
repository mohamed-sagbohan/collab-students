import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Users, BookOpen, FilePen, TrendingUp, ArrowRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { PageHeader } from '../../components/ui/PageHeader'
import { ActionCard } from '../../components/ui/ActionCard'
import { Avatar } from '../../components/ui/Avatar'
import RecentResults from '../../components/staff/RecentResults'
import { ROLE_LABEL } from '../../lib/roles'

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [usersRes, publishedRes, draftRes, progressRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('courses').select('id', { count: 'exact', head: true }).eq('published', true),
        supabase.from('courses').select('id', { count: 'exact', head: true }).eq('published', false),
        supabase.from('progress').select('id', { count: 'exact', head: true }).eq('completed', true),
      ])
      return {
        users: usersRes.count ?? 0,
        published: publishedRes.count ?? 0,
        drafts: draftRes.count ?? 0,
        completions: progressRes.count ?? 0,
      }
    },
  })

  const cards = [
    { label: 'Utilisateurs inscrits', value: stats?.users, icon: Users, tone: 'sky', to: '/admin/utilisateurs' },
    { label: 'Cours publiés', value: stats?.published, icon: BookOpen, tone: 'coral', to: '/admin/cours' },
    { label: 'Brouillons', value: stats?.drafts, icon: FilePen, tone: 'gold', to: '/admin/cours' },
    { label: 'Leçons terminées', value: stats?.completions, icon: TrendingUp, tone: 'green', to: '/admin/analytics' },
  ]

  const { data: newcomers = [], isLoading: loadingNewcomers } = useQuery({
    queryKey: ['admin-newcomers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, role, created_at')
        .order('created_at', { ascending: false })
        .limit(6)
      if (error) throw error
      return data ?? []
    },
  })

  const shortcuts = [
    { to: '/admin/suivi', scene: 'live', title: 'Suivi en direct', description: 'Les résultats dès qu’un exercice est rendu.', live: true },
    { to: '/admin/editeur', scene: 'pencil', title: 'Écrire un cours', description: 'Leçons, exercices, puis publication.' },
    { to: '/admin/utilisateurs', scene: 'people', title: 'Gérer les comptes', description: 'Les profils et leurs rôles.' },
    { to: '/admin/messagerie', scene: 'messages', title: 'Répondre aux questions', description: 'Les messages des apprenants.' },
    { to: '/admin/appels', scene: 'phone', title: 'Historique des appels', description: 'Appels reçus, passés et manqués.' },
    { to: '/admin/analytics', scene: 'chart', title: 'Statistiques', description: 'Activité, cours suivis, export.' },
  ]

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        scene="console"
        title="Vue d’ensemble"
        description="L’état de la plateforme en un coup d’œil."
      />

      {/* Statistiques */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">
          Chiffres clés
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)
            : cards.map(({ label, value, icon, tone, to }) => (
                <StatCard
                  key={label}
                  icon={icon}
                  tone={tone}
                  label={label}
                  value={value ?? 0}
                  to={to}
                  trailing={
                    <ArrowRight
                      className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  }
                />
              ))}
        </div>
      </section>

      {/* Raccourcis */}
      <section aria-labelledby="raccourcis" className="mb-10">
        <h2 id="raccourcis" className="type-h3 pb-4">Raccourcis</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shortcuts.map((s) => (
            <li key={s.to}><ActionCard {...s} /></li>
          ))}
        </ul>
      </section>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] xl:items-start">
        <RecentResults to="/admin/suivi" />

        {/* Derniers inscrits */}
        <section aria-labelledby="inscrits" className="min-w-0">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 id="inscrits" className="type-h3">Derniers inscrits</h2>
            <Link to="/admin/utilisateurs" className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary">
              Tout voir
              <span className="sr-only">: utilisateurs</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
          {loadingNewcomers ? (
            <Skeleton className="h-72" />
          ) : newcomers.length === 0 ? (
            <p className="panel p-5 text-sm text-muted-foreground">Aucun inscrit à afficher.</p>
          ) : (
            <ul className="panel-list">
              {newcomers.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-4">
                  <Avatar name={p.name} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{p.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{ROLE_LABEL[p.role] ?? p.role}</p>
                  </div>
                  <p className="shrink-0 text-sm text-muted-foreground">
                    {new Date(p.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
