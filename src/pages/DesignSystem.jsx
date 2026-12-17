import { useEffect, useState } from 'react'
import {
  BookOpen, CheckCircle2, AlertTriangle, Info, XCircle,
  ArrowRight, Download, Trash2, Play, Lock,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Dialog } from '../components/ui/Dialog'
import { EmptyState } from '../components/ui/EmptyState'
import { FormField } from '../components/ui/FormField'
import { IconBadge } from '../components/ui/IconBadge'
import { Input } from '../components/ui/Input'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressBar } from '../components/ui/ProgressBar'
import { StatCard } from '../components/ui/StatCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { ThemeToggle } from '../components/ThemeToggle'

const PALETTE = [
  { name: 'Studio', token: '--background', value: '#E9EFF6', use: 'Fond de page', dark: false },
  { name: 'Surface', token: '--card', value: '#FFFFFF', use: 'Cartes, panneaux', dark: false },
  { name: 'Tranche', token: '--edge', value: '#BCCADB', use: 'Relief sous les surfaces', dark: false },
  { name: 'Encre', token: '--foreground', value: '#14202E', use: 'Texte principal — 14,2:1', dark: true },
  { name: 'Encre secondaire', token: '--muted-foreground', value: '#46556A', use: 'Texte courant — 6,5:1', dark: true },
  { name: 'Filet', token: '--border', value: '#CDD8E5', use: 'Séparations, contours', dark: false },
  { name: 'Accent orangé', token: '--primary', value: '#B03A12', use: 'Action — 5,2:1 · blanc 6,1:1', dark: true },
  { name: 'Succès', token: '--success', value: '#14603C', use: 'Réussite — 7,6:1', dark: true },
  { name: 'Avertissement', token: '--warning', value: '#7A4B00', use: 'À revoir — 7,4:1', dark: true },
  { name: 'Erreur', token: '--destructive', value: '#9B1C1C', use: 'Échec — 8,2:1', dark: true },
]

const SPACING = [8, 16, 24, 32, 40, 48, 64, 80]

function Section({ title, description, children }) {
  return (
    <section className="border-t border-border pt-10 mt-10">
      <h2 className="type-h2 text-foreground">{title}</h2>
      {description && <p className="type-body text-muted-foreground mt-1 mb-6 prose-width">{description}</p>}
      {children}
    </section>
  )
}

function DarkSample() {
  return (
    <div className="dark bg-background text-foreground rounded-lg border border-border p-6">
      <p className="type-small text-muted-foreground mb-4">Mêmes composants, mêmes tokens, accent éclairci.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button>Commencer</Button>
        <Button variant="secondary">Enregistrer</Button>
        <StatusBadge variant="success" icon={CheckCircle2}>Terminé</StatusBadge>
        <StatusBadge variant="warning" icon={AlertTriangle}>À revoir</StatusBadge>
      </div>
      <div className="mt-4 max-w-sm">
        <Input placeholder="Adresse e-mail" aria-label="Exemple de champ en mode sombre" />
      </div>
      <div className="mt-4">
        <ProgressBar value={62} label="Progression (exemple sombre)" />
      </div>
    </div>
  )
}

export default function DesignSystem() {
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    document.title = 'Design system — LearnIT'
  }, [])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="container-page py-10 sm:py-14">
        <div className="flex items-start justify-between gap-6">
          <PageHeader
            eyebrow="Étape 2 — fondations"
            eyebrowIcon={BookOpen}
            title="Design system LearnIT"
            description="Le bureau en 3D : un objet par espace, des surfaces en relief, un seul accent. Cette planche utilise les composants réels de l'application."
            className="mb-0"
          />
          <ThemeToggle />
        </div>

        <Section
          title="Couleurs"
          description="Un rôle, une valeur. L'accent ne sert qu'à l'action principale et à l'état actif. Tous les couples texte/fond passent AA, la plupart AAA."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PALETTE.map((c) => (
              <div key={c.token} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                <span
                  className="w-11 h-11 rounded-md border border-border shrink-0"
                  style={{ backgroundColor: c.value }}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">{c.name}</span>
                  <span className="block type-caption">{c.value}</span>
                  <span className="block type-caption">{c.use}</span>
                </span>
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Typographie"
          description="Bricolage Grotesque, une seule famille. Six tailles : 14, 16, 18, 24, 32 et 48–56 px. Trois graisses : 400, 500, 600."
        >
          <div className="space-y-6">
            <div>
              <p className="type-caption mb-1">Display · 48–56 / 600</p>
              <p className="type-display text-foreground">Apprendre l'informatique, concrètement.</p>
            </div>
            <div>
              <p className="type-caption mb-1">Titre 1 · 32 / 600</p>
              <p className="type-h1 text-foreground">Maîtriser son ordinateur</p>
            </div>
            <div>
              <p className="type-caption mb-1">Titre 2 · 24 / 600</p>
              <p className="type-h2 text-foreground">Les dossiers et les fichiers</p>
            </div>
            <div>
              <p className="type-caption mb-1">Titre 3 · 18 / 600</p>
              <p className="type-h3 text-foreground">Créer un dossier en trois étapes</p>
            </div>
            <div className="prose-width">
              <p className="type-caption mb-1">Corps · 16 / 400 · interligne 1,6</p>
              <p className="type-body text-foreground">
                Une leçon tient sur un écran. On montre d'abord le geste, puis on le fait faire.
                Les exercices sont corrigés immédiatement, avec une explication courte.
              </p>
            </div>
            <div>
              <p className="type-caption mb-1">Petit · 14 / 400</p>
              <p className="type-small text-muted-foreground">
                Progression enregistrée automatiquement · 4 leçons sur 7
              </p>
            </div>
          </div>
        </Section>

        <Section
          title="Espacement"
          description="Grille de 8 px. Les sections respirent de 80 px, le contenu tient sur 1120 px."
        >
          <div className="space-y-2">
            {SPACING.map((n) => (
              <div key={n} className="flex items-center gap-4">
                <span className="type-caption w-12 text-right tabular-nums">{n} px</span>
                <span className="h-3 bg-primary/20 border border-primary/30 rounded-sm" style={{ width: n }} />
              </div>
            ))}
          </div>
        </Section>

        <Section
          title="Boutons"
          description="Une hauteur de cible de 44 px minimum, un rayon de 8 px, aucune ombre. L'état de chargement ne change pas la taille du bouton."
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button>Commencer le cours</Button>
            <Button variant="secondary">Enregistrer</Button>
            <Button variant="outline">Aperçu</Button>
            <Button variant="ghost">Annuler</Button>
            <Button variant="destructive">Supprimer</Button>
            <Button loading>Envoi…</Button>
            <Button disabled>Indisponible</Button>
            <Button size="icon" aria-label="Lecture"><Play className="w-4 h-4" /></Button>
            <Button size="icon" variant="secondary" aria-label="Télécharger"><Download className="w-4 h-4" /></Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <Button size="sm">Petit · 44 px</Button>
            <Button size="md">Moyen · 44 px</Button>
            <Button size="lg">Grand · 52 px</Button>
          </div>
        </Section>

        <Section
          title="Champs et formulaires"
          description="Le libellé est toujours associé au champ. L'erreur est annoncée (role=alert) et ne repose pas seulement sur la couleur."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl">
            <FormField label="Adresse e-mail" hint="Utilisée pour retrouver ta progression." required>
              {(id, aria) => <Input id={id} type="email" placeholder="prenom@exemple.fr" {...aria} />}
            </FormField>
            <FormField label="Mot de passe" error="8 caractères minimum.">
              {(id, aria) => <Input id={id} type="password" defaultValue="court" {...aria} />}
            </FormField>
            <FormField label="Nom complet" hint="Tel qu'il apparaîtra sur le certificat.">
              {(id, aria) => <Input id={id} placeholder="Marie Dupont" {...aria} />}
            </FormField>
            <FormField label="Champ désactivé">
              {(id) => <Input id={id} value="Non modifiable" disabled readOnly />}
            </FormField>
          </div>
        </Section>

        <Section
          title="Statuts et retours"
          description="Le libellé porte l'information ; la couleur ne fait que renforcer. Aucun message ne disparaît tout seul."
        >
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge variant="success" icon={CheckCircle2}>Terminé</StatusBadge>
            <StatusBadge variant="warning" icon={AlertTriangle}>À revoir</StatusBadge>
            <StatusBadge variant="info" icon={Info}>En cours</StatusBadge>
            <StatusBadge variant="destructive" icon={XCircle}>Échec</StatusBadge>
            <StatusBadge variant="neutral" icon={Lock}>Verrouillé</StatusBadge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
            <div>
              <p className="type-caption mb-2">Progression · 62 %</p>
              <ProgressBar value={62} label="Progression du cours, 62 pour cent" />
            </div>
            <div>
              <p className="type-caption mb-2">Progression · 25 %</p>
              <ProgressBar value={25} variant="success" label="Progression du cours, 25 pour cent" />
            </div>
          </div>
        </Section>

        <Section
          title="Cartes et états"
          description="Une carte a un filet, un rayon, une ombre basse. Elle ne se soulève pas au survol."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <IconBadge icon={BookOpen} size="sm" />
              <p className="type-h3 text-foreground mt-3">Cours structurés</p>
              <p className="type-small text-muted-foreground mt-1">Des leçons courtes, dans un ordre explicite.</p>
            </Card>
            <Card interactive>
              <IconBadge icon={CheckCircle2} size="sm" color="text-success" bg="bg-success/10" />
              <p className="type-h3 text-foreground mt-3">Exercices corrigés</p>
              <p className="type-small text-muted-foreground mt-1">La correction explique le geste, pas seulement la réponse.</p>
            </Card>
            <StatCard icon={BookOpen} label="Leçons terminées" value="12" to="/cours" />
          </div>
          <div className="mt-4">
            <EmptyState
              icon={BookOpen}
              title="Aucun cours commencé"
              description="Choisis un cours dans le catalogue pour afficher ta progression ici."
              action={<Button size="sm">Voir le catalogue <ArrowRight className="w-4 h-4" /></Button>}
            />
          </div>
        </Section>

        <Section
          title="Dialogue"
          description="Le focus reste dans la fenêtre, Échap la ferme, le fond n'est pas flouté."
        >
          <Button variant="secondary" onClick={() => setDialogOpen(true)}>Ouvrir le dialogue</Button>
          <Dialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            title="Supprimer ce brouillon ?"
            description="Le cours et ses leçons seront retirés. Cette action ne peut pas être annulée."
          >
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-6">
              <Button variant="ghost" onClick={() => setDialogOpen(false)}>Annuler</Button>
              <Button variant="destructive" onClick={() => setDialogOpen(false)}>
                <Trash2 className="w-4 h-4" /> Supprimer
              </Button>
            </div>
          </Dialog>
        </Section>

        <Section
          title="Mode sombre"
          description="Option, jamais défaut. Les rôles sont identiques ; seules les valeurs changent. L'accent s'éclaircit pour rester lisible sur l'encre."
        >
          <DarkSample />
        </Section>

        <Section title="Règles à respecter sur tous les écrans">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 type-body text-foreground">
            <li>Un seul accent : action principale et état actif.</li>
            <li>Aucun dégradé, halo, flou de verre, néon ni ombre lourde.</li>
            <li>Pas d'animation d'entrée ; transitions de 120–200 ms au maximum.</li>
            <li>Cible tactile de 44 × 44 px minimum.</li>
            <li>Icônes lucide uniquement, trait 1,75, jamais d'emoji décoratif.</li>
            <li>L'information n'est jamais portée par la couleur seule.</li>
            <li>Une seule police, six tailles, trois graisses.</li>
            <li>Contraste AA minimum, AAA quand c'est possible.</li>
          </ul>
        </Section>

        <div className="border-t border-border mt-10 pt-6 type-small text-muted-foreground">
          Planche locale, non incluse dans le build de production · <span>/design-system</span>
        </div>
      </main>
    </div>
  )
}
