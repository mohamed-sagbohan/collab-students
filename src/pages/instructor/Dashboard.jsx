import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { BookOpen, Eye, Activity, Users, ArrowRight, PenLine } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { Skeleton } from '../../components/Skeleton'
import { StatCard } from '../../components/ui/StatCard'
import { PublishBadge } from '../../components/ui/StatusBadge'
import { PageHeader } from '../../components/ui/PageHeader'
import { EmptyState } from '../../components/ui/EmptyState'
import { TableShell, Table, THead, TH, TBody, TR, TD, MobileCards } from '../../components/ui/Table'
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
      const today = new Date().toISOString().split('T')[0]
      const [totalRes, todayRes, studentsRes] = await Promise.all([
        supabase.from('exercise_results').select('id', { count: 'exact', head: true }),
        supabase.from('exercise_results').select('id', { count: 'exact', head: true }).gte('created_at', today),
        supabase.from('exercise_results').select('user_id'),
      ])
      const uniqueStudents = new Set(studentsRes.data?.map((r) => r.user_id) ?? []).size
      return {
        total: totalRes.count ?? 0,
        today: todayRes.count ?? 0,
        students: uniqueStudents,
      }
    },
  })
  const published = courses?.filter((c) => c.published).length ?? 0
  const cards = [
    { label: 'Cours au total', value: courses?.length ?? 0, icon: BookOpen },
    { label: 'Cours publiés', value: published, icon: Eye },
    { label: 'Exercices aujourd’hui', value: activityStats?.today ?? 0, icon: Activity },
    { label: 'Apprenants actifs', value: activityStats?.students ?? 0, icon: Users },
  ]
  return (
    <div>
      <PageHeader
        hero
        eyebrow="Espace formateur"
        title="Tableau de bord"
        description="Vue d’ensemble du catalogue et des apprenants."
        actions={
          <Link
            to="/formateur/suivi"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Activity className="h-4 w-4" aria-hidden="true" />
            Suivi en direct
          </Link>
        }
      />
      {/* Chiffres */}
      <section aria-labelledby="chiffres" className="mb-10">
        <h2 id="chiffres" className="sr-only">Chiffres clés</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)
            : cards.map((card) => <StatCard key={card.label} {...card} />)
          }
        </div>
      </section>
      {/* Raccourcis */}
      <section aria-labelledby="raccourcis" className="mb-10">
        <div className="border-b border-border pb-3">
          <h2 id="raccourcis" className="type-h3">Raccourcis</h2>
        </div>
        <ul className="divide-y divide-border border-b border-border">
          <li>
            <Link to="/formateur/suivi" className="group flex min-h-16 items-center gap-4 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                <Activity className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-medium text-foreground transition-colors group-hover:text-primary">
                    Suivi en direct des exercices
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
                    En direct
                  </span>
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                  Les résultats des apprenants arrivent dès qu’ils soumettent un exercice.
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link to="/formateur/editeur" className="group flex min-h-16 items-center gap-4 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted">
                <PenLine className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-base font-medium text-foreground transition-colors group-hover:text-primary">
                  Écrire un cours
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                  Rédigez les leçons et les exercices, puis publiez quand tout est prêt.
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </section>
      {/* Catalogue */}
      <section aria-labelledby="catalogue">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border pb-3">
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
          <div className="border-b border-border">
            {/* Tableau desktop */}
            <TableShell>
              <Table>
                <THead>
                  <TH>Cours</TH>
                  <TH>Formateur</TH>
                  <TH align="center">Leçons</TH>
                  <TH>Statut</TH>
                </THead>
                <TBody>
                  {courses.map((course) => (
                    <TR key={course.id}>
                      <TD className="max-w-md">
                        <p className="text-base font-medium text-foreground">{course.title}</p>
                        {course.description && (
                          <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{course.description}</p>
                        )}
                      </TD>
                      <TD className="text-sm text-muted-foreground">
                        {course.profiles?.name ?? '—'}
                      </TD>
                      <TD align="center" className="text-sm tabular-nums text-muted-foreground">
                        {course.lessons?.[0]?.count ?? 0}
                      </TD>
                      <TD>
                        <PublishBadge published={course.published} />
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableShell>
            {/* Liste mobile */}
            <MobileCards>
              {courses.map((course) => {
                const lessonCount = course.lessons?.[0]?.count ?? 0
                return (
                  <div key={course.id} className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-base font-medium leading-snug text-foreground">{course.title}</p>
                      <PublishBadge published={course.published} className="shrink-0" />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {lessonCount} leçon{lessonCount !== 1 ? 's' : ''}
                      {course.profiles?.name ? ` · ${course.profiles.name}` : ''}
                    </p>
                  </div>
                )
              })}
            </MobileCards>
          </div>
        )}
      </section>
    </div>
  )
}
