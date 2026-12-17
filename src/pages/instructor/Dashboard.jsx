import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { BookOpen, Eye, Activity, Users, Plus } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { startOfDay } from '../../lib/dates'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { PublishBadge } from '../../components/ui/StatusBadge'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/EmptyState'
import { ActionCard } from '../../components/ui/ActionCard'
import { CourseCard } from '../../components/ui/CourseCard'
import { buttonVariants } from '../../components/ui/Button'
import RecentResults from '../../components/staff/RecentResults'

const SHORTCUTS = [
  { to: '/formateur/suivi', scene: 'live', title: 'Suivi en direct', description: 'Les résultats dès qu’un exercice est rendu.', live: true },
  { to: '/formateur/messagerie', scene: 'messages', title: 'Répondre aux questions', description: 'Les messages des apprenants.' },
  { to: '/formateur/appels', scene: 'phone', title: 'Historique des appels', description: 'Appels reçus, passés et manqués.' },
]

export default function InstructorDashboard() {
  // Charge tous les cours publiés accessibles (pas seulement ceux du formateur)
  const { data: courses, isLoading } = useQuery({
    queryKey: ['instructor-all-courses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('courses')
        .select(`
          id, title, description, published, created_at,
          lessons(count),
          profiles:instructor_id (name)
        `)
        .order('created_at', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })
  // Compte les résultats d'exercices globaux pour ce tableau de bord
  const { data: activityStats } = useQuery({
    queryKey: ['instructor-activity-stats'],
    queryFn: async () => {
      const today = startOfDay().toISOString()
      const [totalRes, todayRes, studentsRes] = await Promise.all([
        supabase.from('exercise_results').select('id', { count: 'exact', head: true }),
        supabase.from('exercise_results').select('id', { count: 'exact', head: true }).gte('created_at', today),
        // Compté par le serveur : une liste s'arrêterait à 1 000 résultats.
        supabase.from('profiles').select('id, exercise_results!inner(id)', { count: 'exact', head: true }).eq('role', 'apprenante'),
      ])
      return {
        total: totalRes.count ?? 0,
        today: todayRes.count ?? 0,
        students: studentsRes.count ?? 0,
      }
    },
  })
  const published = courses?.filter((c) => c.published).length ?? 0
  const cards = [
    { label: 'Cours au total', value: courses?.length ?? 0, icon: BookOpen, tone: 'coral' },
    { label: 'Cours publiés', value: published, icon: Eye, tone: 'green' },
    { label: 'Exercices aujourd’hui', value: activityStats?.today ?? 0, icon: Activity, tone: 'gold' },
    { label: 'Apprenants actifs', value: activityStats?.students ?? 0, icon: Users, tone: 'sky' },
  ]
  return (
    <div>
      <PageHeader
        eyebrow="Espace formateur"
        scene="dashboard"
        title="Tableau de bord"
        description="Vue d’ensemble du catalogue et des apprenants."
        actions={
          <Link to="/formateur/editeur/nouveau" className={buttonVariants()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouveau cours
          </Link>
        }
      />
      {/* Chiffres */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">Chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>
      {/* Raccourcis */}
      <section aria-labelledby="raccourcis" className="mb-10">
        <h2 id="raccourcis" className="type-h3 pb-4">Raccourcis</h2>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {SHORTCUTS.map((s) => (
            <li key={s.to}><ActionCard {...s} /></li>
          ))}
        </ul>
      </section>
      <div className="mb-10">
        <RecentResults to="/formateur/suivi" />
      </div>
      {/* Catalogue */}
      <section aria-labelledby="catalogue">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4">
          <h2 id="catalogue" className="type-h3">Catalogue</h2>
          {!isLoading && courses?.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {courses.length} cours · {published} publiés
            </p>
          )}
        </div>
        {isLoading && (
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16" />)}
          </div>
        )}
        {!isLoading && courses?.length === 0 && (
          <EmptyState
            icon={BookOpen}
            title="Aucun cours dans le catalogue"
            description="Créez votre premier cours depuis l’éditeur pour le voir apparaître ici."
          />
        )}
        {!isLoading && courses?.length > 0 && (
          <ul className="grid gap-5 xl:grid-cols-2">
            {courses.map((course) => {
              const lessonCount = course.lessons?.[0]?.count ?? 0
              return (
                <li key={course.id}>
                  <CourseCard
                    title={course.title}
                    description={course.description}
                    meta={
                      <>
                        <PublishBadge published={course.published} />
                        <span>
                          {lessonCount} leçon{lessonCount !== 1 ? 's' : ''}
                          {course.profiles?.name ? ` · ${course.profiles.name}` : ''}
                        </span>
                      </>
                    }
                  />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
