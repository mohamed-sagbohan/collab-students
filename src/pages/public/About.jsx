import { Link } from 'react-router'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'

export default function About() {
  return (
    <InfoPage
      scene="computer"
      title="À propos de LearnIT"
      intro="LearnIT est une plateforme gratuite d’initiation à l’informatique, conçue pour les personnes qui n’ont jamais vraiment utilisé un ordinateur."
    >
      <ArticleSection title="Pourquoi cette plateforme existe">
        <p>
          Beaucoup de formations en informatique commencent à un niveau qui suppose déjà acquis
          les gestes de base : ouvrir un fichier, utiliser une souris, retrouver un document
          téléchargé. Pour une personne qui débute, ce sont précisément ces gestes qui bloquent.
        </p>
        <p>
          LearnIT reprend le point de départ. Le premier cours traite de l’allumage, de
          l’extinction, du bureau, de la souris, du clavier et de l’organisation des fichiers.
          Les cours suivants s’appuient sur ces bases, sans les répéter indéfiniment.
        </p>
      </ArticleSection>

      <ArticleSection title="Comment les cours sont construits">
        <p>
          Chaque cours est découpé en leçons courtes, dans un ordre explicite. Une leçon présente
          un seul geste, puis propose de le refaire. Les exercices sont corrigés immédiatement,
          avec une explication courte.
        </p>
        <p>
          La progression est enregistrée leçon par leçon. Une leçon déjà terminée reste
          accessible : vous pouvez relire sans perdre votre avancement.
        </p>
      </ArticleSection>

      <ArticleSection title="Qui écrit les cours">
        <p>
          Les cours sont rédigés par des formateurs et publiés sous leur responsabilité. Chaque
          cours est associé à un formateur identifié dans l’application.
        </p>
        <p>
          Les contenus sont propres à LearnIT. Les marques citées — Microsoft, Google et autres —
          appartiennent à leurs propriétaires et ne parrainent pas la plateforme.
        </p>
      </ArticleSection>

      <ArticleSection title="Ce que LearnIT ne promet pas">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Un diplôme reconnu par l’État. Les attestations délivrées sont des attestations de
            suivi.
          </li>
          <li>Un emploi ou une reconversion professionnelle garantis.</li>
          <li>
            Un accompagnement individuel personnalisé. L’équipe répond aux questions, mais ne
            remplace pas un formateur en présentiel.
          </li>
          <li>Une maîtrise complète de l’informatique en quelques jours.</li>
        </ul>
      </ArticleSection>

      <ArticleSection title="Gratuité et indépendance">
        <p>
          L’accès aux cours ne dépend d’aucun paiement. Le site ne diffuse pas de publicité, ne
          propose pas d’offre premium et ne revend pas les données des apprenants.
        </p>
        <p>
          Les comptes servent uniquement à enregistrer la progression, à conserver les résultats
          des exercices et à permettre les échanges avec l’équipe. La page{' '}
          <Link to="/confidentialite" className="doc-link">
            Politique de confidentialité
          </Link>{' '}
          détaille les données concernées.
        </p>
      </ArticleSection>

      <ArticleSection title="Accessibilité">
        <p>
          Le site vise le niveau AA des recommandations WCAG : navigation au clavier, focus
          visibles, contrastes vérifiés, textes alternatifs et aucune information portée par la
          couleur seule. Les pages sont volontairement légères.
        </p>
        <p>
          L’accessibilité est un travail continu. Si un contenu vous bloque, signalez-le via la{' '}
          <Link to="/contact" className="doc-link">
            page Contact
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection title="Une question, une correction">
        <p>
          Une leçon incomplète, une erreur, une suggestion ? L’équipe lit les messages envoyés
          depuis la messagerie du site. Les corrections sont publiées au fil de l’eau.
        </p>
      </ArticleSection>
    </InfoPage>
  )
}
