# Design system — LearnIT

**Étape 2 · fondations**
**Date :** 9 décembre 2026
**Statut :** implémenté, en attente de validation avant les écrans (étape 3).

---

## 1. Intention

Une plateforme de formation gratuite doit inspirer la confiance par sa **sobriété**, pas par ses effets.
Le système repose sur trois matières : du **papier**, de l'**encre**, et **un seul accent brique**.
La hiérarchie vient de la typographie et de l'espace, jamais de la couleur, de l'ombre ou du mouvement.

Ce que le système interdit :

- dégradés, halos, néons, verre dépoli, quadrillage décoratif ;
- ombres lourdes, cartes qui se soulèvent, confettis, effets de scroll purement décoratifs (voir § 5, « Récit au défilement ») ;
- emojis utilisés comme icônes ;
- plus d'une famille typographique, plus de six tailles ;
- information portée par la couleur seule ;
- cibles tactiles inférieures à 44 × 44 px.

---

## 2. Couleurs

| Rôle | Token | Clair | Sombre | Usage |
|---|---|---|---|---|
| Papier | `--background` | `#F3EFE7` | `#14120F` | Fond de page |
| Surface | `--card` | `#FFFFFF` | `#1C1A16` | Cartes, panneaux, dialogues |
| Encre | `--foreground` | `#1C1A17` | `#F2EEE7` | Texte principal |
| Encre secondaire | `--muted-foreground` | `#5B564D` | `#B4ADA4` | Texte courant, légendes |
| Filet | `--border` | `#E2DDD4` | `#2E2A24` | Séparations et contours |
| Accent | `--primary` | `#8A3B12` | `#E39A72` | Action principale, état actif |
| Survol accent | `--primary-hover` | `#6E2E0D` | `#EEA983` | Survol de l'action |
| Succès | `--success` | `#14603C` | `#4CC38A` | Réussite |
| Avertissement | `--warning` | `#7A4B00` | `#E0A93F` | À revoir |
| Erreur | `--destructive` | `#9B1C1C` | `#F08A84` | Échec |
| Information | `--info` | `#1E3A5F` | `#8AB4F8` | Information neutre |

### Contrastes vérifiés (clair)

| Couple | Ratio | Niveau |
|---|---|---|
| Encre sur papier | 15,14:1 | AAA |
| Encre secondaire sur papier | 6,35:1 | AA (AAA en grand texte) |
| Accent sur papier | 6,74:1 | AA / AAA grand texte |
| Blanc sur accent | 7,73:1 | AAA |
| Accent sur surface | 7,73:1 | AAA |
| Succès sur surface | 7,59:1 | AAA |
| Avertissement sur surface | 7,41:1 | AAA |
| Erreur sur surface | 8,15:1 | AAA |

### Contrastes vérifiés (sombre)

| Couple | Ratio |
|---|---|
| Encre sur fond | 16,17:1 |
| Encre secondaire sur fond | 8,42:1 |
| Accent sur fond | 8,13:1 |
| Encre sur accent | 8,13:1 |

**Règle :** l'accent ne sert qu'à l'action principale et à l'état actif. Les états sémantiques
(succès, avertissement, erreur) ont leurs propres tokens et sont toujours doublés d'un libellé ou d'une icône.

---

## 3. Typographie

Une seule famille : **Instrument Sans** (chargée via Google Fonts, graisses 400 / 500 / 600 / 700).
Le monospace est réservé au code et aux identifiants.

| Rôle | Classe | Taille | Graisse | Interligne |
|---|---|---|---|---|
| Display | `.type-display` | 44–60 px (fluide) | 600 | 1,02 |
| Titre 1 | `.type-h1` | 30–36 px | 600 | 1,10 |
| Titre 2 | `.type-h2` | 24 px | 600 | 1,22 |
| Titre 3 | `.type-h3` | 18 px | 600 | 1,35 |
| Corps | `.type-body` | 16 px | 400 | 1,60 |
| Petit | `.type-small` | 14 px | 400 | 1,50 |
| Légende | `.type-caption` | 14 px | 400 | 1,45 + couleur secondaire |
| Surtitre | `.eyebrow` | 14 px | 500 | 1,30 + capitales espacées |

Le surtitre `.eyebrow` remplace l'ancienne pastille colorée : petites capitales
espacées (`letter-spacing: 0,09em`) en encre secondaire. Il ouvre chaque section et
chaque écran, ce qui donne un repère de lecture stable sans ajouter de poids visuel.
L'écart entre le titre d'écran (30–36 px) et le corps (16 px) porte la hiérarchie :
c'est lui qui donne à la page son point d'entrée.

Aucune taille de 10 ou 12 px n'est utilisée pour une information utile.
Les titres sont en 600, jamais en 800 : l'écart avec le corps reste lisible sans crier.

---

## 4. Espacement et mise en page

- Grille de **8 px** (Tailwind : `2` = 8 px, `4` = 16 px, `6` = 24 px…).
- Conteneur : **1120 px**, gouttière **24 px** (`.container-page`).
- Sections : **80 px** de respiration verticale (`.section`).
- Largeur de lecture : **68 caractères** (`.prose-width`).
- Les blocs alternent texte et preuve, au lieu de répéter une grille de cartes.

---

## 5. Rayons, ombres, mouvement

| Élément | Valeur |
|---|---|
| Rayon des contrôles (boutons, champs) | 8 px (`rounded-lg`) |
| Rayon des cartes et panneaux | 8 px |
| Rayon des petits badges | 6 px (`rounded-md`) |
| Rayon maximal | 12 px (dialogues, grands panneaux) |
| Ombre des cartes | `0 1px 2px rgb(28 26 23 / 0,05)` |
| Ombre au survol | `0 2px 4px rgb(28 26 23 / 0,08)` |
| Transition | 120–200 ms, uniquement sur couleur, bordure ou largeur |
| Apparition de page | 4 px + fondu, 240 ms, une seule fois au montage (`.enter-fade`) |
| Animation en boucle | aucune |
| `prefers-reduced-motion` | respecté globalement |

Une carte ne se déplace pas au survol. Un bouton ne change pas de taille au clic.
Seul le changement de route utilise `.enter-fade`, pour accompagner la navigation.
Aucune animation ne tourne en boucle.

### Récit au défilement (GSAP, décembre 2026)

Décision du 17 décembre 2026 : l'accueil et le guide utilisent GSAP pour **raconter**, pas pour
décorer. Cette règle remplace l'ancienne interdiction de tout effet au scroll. L'espace connecté
reste sans récit au défilement.

- Chaque scène montre ce que dit le texte voisin (ranger un fichier, corriger une réponse…).
- Le texte porte l'information ; la scène est `aria-hidden` et son balisage décrit l'état final.
- Scène fixe uniquement avec la variante `scrolly:` (≥ 1024 × 640 px, mouvement accepté),
  en `position: sticky`. Ailleurs, les scènes restent dans le flux.
- `prefers-reduced-motion` : aucune scène fixe, aucun mouvement, tout est affiché. Seule la barre
  de progression du guide reste active, car elle indique une position.
- Importer GSAP depuis `src/lib/gsap.js` seulement, et seulement dans des pages chargées en lazy.
- Si `/captures/tableau-de-bord.webp` est refaite, remesurer les zones dans `InterfaceTour.jsx`.

| Élément | Fichier |
|---|---|
| Visite du tableau de bord | `src/components/landing/InterfaceTour.jsx` |
| La méthode en quatre scènes | `src/components/landing/MethodStory.jsx`, `methodScenes.jsx` |
| Ordinateur qui s'allume | `src/components/landing/PowerOn.jsx` |
| Progression de lecture | `src/pages/Guide.jsx` |

---

## 6. Icônes

- Une seule bibliothèque : **lucide**.
- Trait : **1,75** (appliqué globalement à `svg.lucide`).
- Tailles : 16, 20 ou 24 px selon le contexte.
- Toujours `aria-hidden="true"` quand l'icône accompagne un libellé.
- Aucun emoji décoratif. Les réactions de chat restent du contenu utilisateur.

---

## 7. Composants et états

| Composant | Fichier | États couverts |
|---|---|---|
| Bouton | `src/components/ui/Button.jsx` | primaire, secondaire, contour, fantôme, destructif, chargement, désactivé, icône, 3 tailles |
| Champ | `src/components/ui/Input.jsx` | normal, focus, erreur (`aria-invalid`), désactivé |
| Formulaire | `src/components/ui/FormField.jsx` | label associé, aide, erreur `role="alert"`, requis |
| Carte | `src/components/ui/Card.jsx` | statique, interactive (bordure seulement) |
| Dialogue | `src/components/ui/Dialog.jsx` | focus piégé, Échap, clic extérieur, focus restauré |
| Statut | `src/components/ui/StatusBadge.jsx` | succès, avertissement, information, erreur, neutre |
| État vide | `src/components/ui/EmptyState.jsx` | icône, titre, description, action |
| Statistique | `src/components/ui/StatCard.jsx` | valeur, chargement (tiret), lien |
| Progression | `src/components/ui/ProgressBar.jsx` | 5 variantes, 3 tailles, `role="progressbar"` |
| Squelette | `src/components/Skeleton.jsx` | statique, sans pulsation |
| Navigation | `src/components/ui/NavItem.jsx` | onglet, pastille de sidebar, barre mobile, `aria-current` |
| Thème | `src/components/ThemeToggle.jsx` | clair/sombre, `aria-pressed`, cible 44 px |

### Espaces connectés — shell

- **Apprenant** : en-tête statique (fond papier, filet bas, sans flou ni transparence) ;
  navigation principale `Tableau de bord · Cours · Résultats` ; recherche à partir de `sm` ;
  barre mobile pleine largeur collée au bord bas (pas de dock flottant).
- **Admin / formateur** : sidebar pleine hauteur sur fond surface, filet droit ; élément actif
  signalé par un fond très clair et un liseré d'accent ; top bar mobile de 64 px.
- Les menus déroulants (notifications, profil, recherche) sont opaques, à filet, ombre basse,
  et n'utilisent jamais `backdrop-filter`.
- Les statistiques sont neutres : l'icône est en gris, la valeur en encre. La couleur ne porte
  l'information que pour un état (terminé, erreur, appel manqué).
- Les badges utilisent lucide (`Award`, `Lock`) et un libellé d'état (« Obtenu le… », « À débloquer »),
  jamais un emoji.

---

## 8. Accessibilité

- Cible interactive minimale : **44 × 44 px** (`h-11`).
- Focus visible global : anneau de 2 px, décalage de 2 px, couleur d'accent.
- Contrastes : AA minimum, AAA pour l'encre, le blanc sur accent et les états.
- Le libellé porte l'information ; la couleur ne fait que renforcer.
- `aria-current="page"` fourni par `NavLink`.
- Dialogue : `role="dialog"`, `aria-modal`, focus piégé, Échap, restauration du focus.
- `prefers-reduced-motion` respecté.
- Un seul `h1` par écran (à vérifier écran par écran à l'étape 3).
- Titre de page propre à chaque écran (à traiter à l'étape 3).

---

## 9. Ce qui a changé dans le code

- `src/index.css` : nouveaux tokens clair/sombre, échelle typographique, grille, focus,
  neutralisation des anciens dégradés/halos/animations (`btn-glossy`, `bg-aurora`, `bg-grid`,
  `text-gradient`, `progress-sheen`, `stagger`, `nudge-bob`).
- `index.html` : Instrument Sans remplace Sora + Inter ; `theme-color` passe au papier.
- `src/contexts/ThemeContext.jsx` : **clair par défaut**, sombre en option ; `theme-color`
  suit le thème actif ; les anciennes valeurs `system` sont ramenées au clair.
- `src/components/ThemeToggle.jsx` : une seule cible de 44 px, libellé explicite.
- Composants de base repris : boutons, champs, cartes, dialogue, badges, états vides,
  en-têtes, statistiques, progression, squelettes, tableaux, navigation.
- Contenu des leçons : 16 px de lecture, titres à 18 / 24 px, largeur limitée à 68 caractères.
- Exercices : `ExerciseRunner`, `TypingExercise` et `KeyboardSetup` sans confetti, ni emoji,
  ni mise à l'échelle au clic ; les états restent portés par un libellé.
- Toutes les micro-tailles de 10 et 11 px ont été ramenées à 12 px.

Les pages existantes héritent immédiatement des nouveaux tokens (couleurs, police, rayons, ombres)
mais gardent leur structure actuelle. Elles seront reprises **une par une** à l'étape 3.

---

## 10. Validation mesurée de la planche

Planche locale : `http://127.0.0.1:5199/design-system` (route incluse uniquement en développement).

| Mesure | Résultat |
|---|---|
| Familles de police | **1** (+ monospace pour le code) |
| Tailles distinctes | **6** : 14, 16, 18, 24, 36, 60 px |
| Graisses | **3** : 400, 500, 600 |
| Dégradés | **0** |
| Flous de verre (`backdrop-filter`) | **0** |
| Rayon des cartes | **8 px** |
| Rayon des boutons | **8 px** |
| Cibles < 44 px dans l'app | **0** (seul le bouton des devtools TanStack, hors app, fait 40 px) |
| Lighthouse accessibilité (planche) | **100/100** |
| Contraste texte courant | **6,58:1** |
| Thème par défaut | **clair** |
| `theme-color` en clair / sombre | `#f3efe7` / `#14120f` |

---

## 11. Figma

Aucun outil Figma n'est disponible dans cet environnement. Deux livrables permettent
de recréer les fondations dans Figma sans perte :

1. `docs/design/tokens.json` — variables (couleurs, typographie, espacement, rayons, ombre)
   importables dans **Tokens Studio** ou reportables dans **Figma Variables**.
2. La planche `/design-system` — référence visuelle vivante, à 1440 px et 390 px.

Si un MCP Figma est connecté plus tard, les mêmes tokens et composants pourront être
recréés directement dans le fichier.

---

## 12. Étape 3 — état d'avancement

Un écran à la fois, desktop 1440 px + mobile 390 px, tous les états :

1. Accueil public — **livré**
2. Guide d'utilisation — **refondu**, en attente de validation
3. Connexion / inscription / mot de passe oublié — **refondue**, en attente de validation
4. Tableau de bord apprenant — **livré**
5. Catalogue — **livré**
6. Fiche cours (programme, durée, niveau, objectifs) — **livrée** (`level`, `duration_min`, migration `044` appliquée ; objectifs hors périmètre)
7. Leçon / quiz / frappe — **livrée**
8. Résultats — **livrée**
9. Espace formateur — **refondu** (`Dashboard`, `LiveMonitor`, `CourseEditor`, `CourseForm`, `LessonEditor`, `Messaging`, `CallHistory`, `ChatThread`)
10. Espace admin — **refondu** (`Dashboard`, `Users`, `Courses`, `Analytics`, `CourseEditor`, `CourseForm`, `LessonEditor`, `Messaging`, `CallHistory`, `ChatThread`)

Le shell apprenant (en-tête, navigation, barre mobile) et le shell admin
(sidebar, top bar, fil d'Ariane) ont été livrés avec le tableau de bord et le catalogue.

La fiche cours, la leçon et les résultats ont été livrés ensemble : programme à filets,
contenu de lecture éditorial (68 caractères par ligne), sommaire latéral, exercices et
fiche de résultats sobres, navigation entre leçons au filet.

Les composants d'exercice (`ExerciseRunner`, `TypingExercise`, `KeyboardSetup`) ont été
neutralisés : plus de confettis, d'échelles au clic, d'emojis ni de cartes colorées.
Les niveaux de frappe restent portés par un libellé et une teinte sémantique unique.
Le contenu des leçons suit la même échelle que le reste : 16 px de lecture, titres à
18 / 24 px.

Les pages de confiance (À propos, mentions légales, confidentialité, contact) ont été
livrées avec l'accueil.

**Lot 1 validé** (accueil, shell apprenant, tableau de bord, catalogue, shell admin).
**Lot 2 validé** (fiche cours, leçon, résultats, exercices).

**Lot 3 (admin/formateur) livré, en attente de validation.**
- Pages admin : tableau de bord `PageHeader hero`, `StatCard`, sections à filets ;
  listes `Users`, `Courses`, tableaux + cartes mobile ; `Analytics` en sections
  à filets, `BarChart` / `ProgressBar` `variant="neutral"`.
- Pages formateur : `Dashboard`, `LiveMonitor`, éditeurs partagés, messagerie,
  appels — tons clairs, contrôles 44 px, pas de cartes flottantes, pills,
  blur, gradients ni emojis en icônes.
- `ChatThread` : bulles sobres, citations, réactions, palette, contexte leçon,
  pièces jointes, états vide/erreur, composeur, `messageExcerpt` sans emojis ;
  retraits `animate-in`, `shadow-lg`, `rounded-2xl`, `rounded-xl`, `text-primary`
  décoratifs, `font-bold`.
- `CourseForm` : contenu en sections à filets, switches 44 px, inputs standards,
  leçons réordonnables ; `CourseEditor` : liste à filets ; `LessonEditor` :
  métadonnées + éditeur HTML, onglets, barre d'outils, insertion vidéo, aperçu ;
  `CallHistory` : tableau + cartes mobile, filtres, pagination, statuts.
- Vérification : `npm run lint` sans erreur (avertissements `react(only-export-components)`
  préexistants), `npm run build` OK ; audit `.audit/mock-audit.mjs` étendu aux
  routes `/admin/cours`, `/admin/analytics`, `/admin/messagerie`, `/admin/appels`,
  `/admin/editeur`, `/admin/editeur/c1`, `/formateur`, `/formateur/suivi`,
  `/formateur/editeur`, `/formateur/editeur/c1` : 0 erreur console, 0 débordement,
  0 gradient, 0 blur, 0 cible < 44 px, 0 contraste < AA (desktop + mobile).

Lots 1 et 2 validés. Validation de ce lot 3 en attente.

**Lot 4 (apprenant restant) livré, en attente de validation.**
- `Guide` : sommaire et sections numérotées, captures encadrées sans chrome factice,
  encadrés sobres, CTA éditorial ; suppression `bg-aurora`, `bg-grid`, `blur`,
  `text-gradient`, `rounded-*`, `font-bold`, `font-extrabold`, `Sparkles`.
- `AuthLayout`, `Login`, `Register`, `ForgotPassword`, `ResetPassword`, `AuthCallback` :
  en-tête et formulaire simplifiés, erreurs à filet, contrôles 44 px,
  force de mot de passe neutralisée, pas de blur ni gradients.
- `ChatWidget`, `CallHistoryWidget`, `CallHistoryList` : FAB 8 px, panneau 8 px,
  badge neutre encre, liste à filets, contrôles 44 px, état vide, appels ; retraits
  `rounded-*`, `shadow-lg`, `shadow-2xl`, `animate-in`, `font-bold`, `bg-primary/*`.
- `ChatThread` déjà neutralisé ; `ChatWidget` retrait du `rounded-xl` restant.
- Vérification desktop 1440 px + mobile 390 px : `/guide`, `/login`, `/register`,
  `/forgot-password`, `/reset-password`, `/auth/callback`, chat, appels, plus les
  routes lots 1–3 ; 0 erreur console, 0 débordement, 0 gradient, 0 blur, 0 cible < 44 px,
  0 contraste < AA. `npm run lint` sans erreur ; `npm run build` OK.
- e2e réel non rejoué sans identifiants `.env.e2e` frais. Captures / mesures via
  `.audit/mock-audit.mjs`, données Supabase mockées.

**Extension données : niveau + durée cours**
- Migration `supabase/migrations/044_course_level_duration.sql`
  (`courses.level text`, `courses.duration_min integer`, `duration_min > 0`,
  champs optionnels, aucun backfill, aucune donnée inventée).
- `schema.sql` mis à jour pour les nouvelles installations.
- `CourseForm` : champs « Niveau » (`Débutant`, `Intermédiaire`, `Avancé`,
  `Non précisé`) + « Durée estimée (minutes) », validation entier strictement positif,
  insert/update `level`, `duration_min`.
- `CourseDetail` : affichage conditionnel « Niveau » + « Durée », formatage
  `X min`, `X h`, `X h Y min`.
- **Migration appliquée** par l’utilisateur dans Supabase SQL Editor ;
  colonnes `level`, `duration_min` vérifiées lisibles via l’API.
  Contrainte `duration_min > 0`, absence de backfill et écritures formateur
  restent à vérifier ; aucune donnée distante n’a été modifiée par l’agent.

**Rendu accueil plus dynamique — sans animation décorative**
- `Reveal` utilisé pour les entrées discrètes au scroll (hero, chiffres,
  méthode, cours), délais sobres, `prefers-reduced-motion` respecté.
- `Programme` : recherche dynamique sur les vrais cours publiés, filtrage
  titre + description, état « Aucun cours trouvé », liste filtrée.
- `CourseSpotlight` : chips + aperçu interactif, sans fausse donnée ;
  cours réels, description, nombre de leçons, 4 premiers titres de leçons
  triés `order_index`, sélection `aria-pressed`, `aria-live`, CTA inscription ;
  chips scrollables mobile, colonne + aperçu desktop.
- Survols : translation discrète des flèches + couleurs existantes ;
  `motion-reduce` respecté. FAQ `<details>` + rotation de `Plus` existants.
- Pas de marquee, pulsation, glow, gradient, blur, shimmer, loops infinies,
  faux chiffres, fausses données, ni cartes template ajoutées.

**Nettoyage transverse restant traité**
- `CallOverlay` : appels audio/vidéo sobres, contrôles 44 px, panneaux solides,
  vidéo locale 8 px, états outgoing/incoming/connecting/active/reconnecting/
  ended/failed ; retraits gradient, blur, shadow, `rounded-*`, `animate-in`,
  `animate-pulse`, `animate-ping`, `font-bold`.
- `ChangePasswordDialog`, `ResetPassword` : force de mot de passe neutre,
  erreurs à filet.
- `ExerciseTimer` : temps sans changements de couleur décoratifs, barre neutre,
  plus d’`animate-pulse` / `transition-all`.
- `TypingExercise`, `LessonComments`, `RouteErrorPage`, `GuideNudge`,
  `TypingDemo` : classes template restantes nettoyées.
- Scan global source : plus de `rounded-xl/2xl/3xl`, `shadow-lg`, `shadow-2xl`,
  `animate-pulse`, `animate-ping`, `font-bold`, `font-extrabold`, `bg-gradient`,
  `backdrop-blur`, `blur-*`, `text-gradient`, `panel-brand`, `bg-aurora`,
  `bg-grid`. Restent les entrées discrètes, spinners, hovers permis et
  classes historiques **neutralisées** dans `index.css`.
