import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Users, BookOpen, Clock, TrendingUp, ArrowRight, Activity, PenLine } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { PageHeader } from '../../components/ui/PageHeader'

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
    { label: 'Utilisateurs inscrits', value: stats?.users, icon: Users, to: '/admin/utilisateurs' },
    { label: 'Cours publiés', value: stats?.published, icon: BookOpen, to: '/admin/cours' },
    { label: 'Brouillons', value: stats?.drafts, icon: Clock, to: '/admin/cours' },
    { label: 'Leçons terminées', value: stats?.completions, icon: TrendingUp, to: '/admin/analytics' },
  ]

  const shortcuts = [
    {
      to: '/admin/suivi',
      icon: Activity,
      title: 'Suivi en direct des exercices',
      description: 'Les résultats arrivent dès qu’un apprenant soumet un exercice.',
      live: true,
    },
    {
      to: '/admin/cours',
      icon: PenLine,
      title: 'Créer ou modifier un cours',
      description: 'Rédigez les leçons, les exercices et publiez quand tout est prêt.',
    },
    {
      to: '/admin/utilisateurs',
      icon: Users,
      title: 'Gérer les comptes',
      description: 'Consultez les profils et ajustez les rôles.',
    },
  ]

  return (
    <div>
      <PageHeader
        hero
        eyebrow="Administration"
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
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)
            : cards.map(({ label, value, icon, to }) => (
                <StatCard
                  key={label}
                  icon={icon}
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
      <section aria-labelledby="raccourcis">
        <div className="border-b border-border pb-3">
          <h2 id="raccourcis" className="type-h3">
            Raccourcis
          </h2>
        </div>
        <ul className="divide-y divide-border border-b border-border">
          {shortcuts.map(({ to, icon: Icon, title, description, live }) => (
            <li key={to + title}>
              <Link to={to} className="group flex min-h-16 items-center gap-4 py-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                  <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-medium text-foreground transition-colors group-hover:text-primary">
                      {title}
                    </span>
                    {live && (
                      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                        En direct
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
