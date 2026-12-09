import { Link } from 'react-router'
import { InfoPage, ArticleSection } from '../../components/public/InfoPage'

export default function Legal() {
  return (
    <InfoPage
      title="Mentions légales"
      intro="Informations relatives à l’édition, à l’hébergement et à l’utilisation du site LearnIT."
      updated="9 décembre 2026"
    >
      <ArticleSection title="Éditeur du site">
        <p>
          LearnIT est un projet pédagogique indépendant consacré à l’initiation à
          l’informatique. Il ne fait l’objet d’aucune activité commerciale : aucun cours n’est
          vendu, aucune publicité n’est diffusée et aucun don n’est demandé.
        </p>
        <p>
          La responsabilité éditoriale est assurée par l’équipe LearnIT. Pour toute question
          relative à l’édition du site, utilisez la{' '}
          <Link to="/contact" className="doc-link">
            page Contact
          </Link>
          .
        </p>
      </ArticleSection>

      <ArticleSection title="Hébergement">
        <p>
          Le site est hébergé par Vercel Inc. (vercel.com). La base de données, l’authentification
          et le stockage des fichiers sont assurés par Supabase Inc. (supabase.com). Les polices
          d’écriture sont chargées depuis Google Fonts.
        </p>
      </ArticleSection>

      <ArticleSection title="Propriété intellectuelle">
        <p>
          Les textes, leçons, exercices, éléments graphiques et la structure du site sont
          protégés par le droit d’auteur. Leur reproduction ou leur diffusion, totale ou
          partielle, est interdite sans autorisation écrite, à l’exception d’un usage personnel
          et non commercial.
        </p>
        <p>
          Les marques et logos cités, notamment Microsoft, Google et Windows, appartiennent à
          leurs propriétaires respectifs. LearnIT n’est ni affilié à ces entreprises ni parrainé
          par elles.
        </p>
      </ArticleSection>

      <ArticleSection title="Données personnelles et cookies">
        <p>
          Les données nécessaires au fonctionnement du compte et au suivi de la progression sont
          décrites dans la{' '}
          <Link to="/confidentialite" className="doc-link">
            politique de confidentialité
          </Link>
          .
        </p>
        <p>
          LearnIT n’utilise pas de cookie publicitaire ni d’outil de mesure d’audience. Seul le
          stockage technique nécessaire au fonctionnement du site est utilisé : session
          d’authentification, préférence de thème et mémorisation de l’aide affichée lors de la
          première visite.
        </p>
      </ArticleSection>

      <ArticleSection title="Responsabilité">
        <p>
          Les contenus sont fournis à titre pédagogique. Ils ne constituent ni un conseil
          professionnel, ni une certification, ni une garantie de résultat. LearnIT s’efforce de
          maintenir les informations exactes et le service disponible, sans pouvoir garantir une
          disponibilité continue ni l’absence totale d’erreurs.
        </p>
        <p>
          Les liens vers des sites externes sont fournis à titre indicatif. LearnIT ne contrôle
          pas leur contenu et décline toute responsabilité à leur égard.
        </p>
      </ArticleSection>

      <ArticleSection title="Droit applicable">
        <p>
          Le présent site et ses conditions d’utilisation sont soumis au droit français. En cas
          de litige, une solution amiable sera recherchée avant toute action contentieuse.
        </p>
      </ArticleSection>
    </InfoPage>
  )
}
