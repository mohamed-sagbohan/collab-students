# Design system — LearnIT

**Direction artistique :** « Le bureau en 3D » (17 décembre 2026), qui remplace « Papier & Encre ».
Les sections 9 à 12 sont l'historique de la version précédente ; en cas de doute, les sections 1 à 8 font foi.

---

## 1. Intention

On apprend ici à se servir d'un bureau : l'ordinateur, le dossier, le clavier, l'enveloppe. La plateforme
montre donc ces objets, en volume, et tout ce qui se touche a un relief.

- **Un objet par espace**, toujours en haut à droite de la page : il dit où l'on est avant le titre.
- **Un relief qui a un sens** : une carte est posée, un bouton est une touche qui s'enfonce, un champ est creux.
- **Un seul accent**, orangé, réservé à l'action principale et à l'état actif.

Ce que le système interdit :

- néons, verre dépoli, confettis, animation en boucle ;
- objet 3D ajouté sans rapport avec la page ; plus d'un objet animé par en-tête ;
- emojis utilisés comme icônes ;
- plus d'une famille typographique ;
- information portée par la couleur ou par un objet seul ;
- cibles tactiles inférieures à 44 × 44 px.

### Les objets

Modélisés dans `src/three/objects.js`, sans fichier 3D externe. Après toute modification : `npm run render:3d`
(ou `npm run render:3d -- desk keys` pour quelques objets), qui refait `public/3d/<objet>-<thème>.webp`.

| Composant | Usage |
|---|---|
| `Scene3D` | en-têtes et accueil : image fixe, remplacée par la 3D en direct sur les machines à l'aise (≥ 1024 px, souris, 4 cœurs, mouvement accepté, pas d'économie de données) |
| `StaticObject` | cartes et listes : image fixe, aucun moteur chargé |
| `courseScene(titre)` | objet d'un cours, le même au catalogue, sur sa page et à l'éditeur |

| Espace | Objet | Espace | Objet |
|---|---|---|---|
| Accueil | `desk` | Vue d'ensemble admin | `console` |
| Tableaux de bord | `dashboard` | Utilisateurs | `people` |
| Catalogue, cours admin | `folder` | Statistiques | `chart` |
| Leçon | `keys` | Suivi en direct | `live` |
| Résultats | `trophy` | Éditeur | `pencil`, `document` |
| Guide | `steps` | Messagerie | `messages` |
| Connexion | `padlock` | Appels | `phone` |
| Inscription | `card` | Confidentialité | `shield` |

---

## 2. Couleurs

| Rôle | Token | Clair | Sombre | Usage |
|---|---|---|---|---|
| Studio | `--background` | `#E9EFF6` | `#0F1722` | Fond de page, éclairé en haut à gauche (`--studio`) |
| Surface | `--card` | `#FFFFFF` | `#182332` | Cartes, panneaux, dialogues |
| Tranche | `--edge` | `#BCCADB` | `#0A111A` | Épaisseur sous les surfaces |
| Encre | `--foreground` | `#14202E` | `#EAF1F8` | Texte principal |
| Encre secondaire | `--muted-foreground` | `#46556A` | `#A9B8C9` | Texte courant, légendes |
| Filet | `--border` | `#CDD8E5` | `#2C3C50` | Séparations et contours |
| Accent | `--primary` | `#B03A12` | `#F0946A` | Action principale, état actif |
| Survol accent | `--primary-hover` | `#97300D` | `#F5A883` | Survol de l'action |
| Tranche accent | `--primary-edge` | `#74240A` | `#B35F39` | Épaisseur des boutons |
| Succès | `--success` | `#14603C` | `#4CC38A` | Réussite |
| Avertissement | `--warning` | `#7A4B00` | `#E0A93F` | À revoir |
| Erreur | `--destructive` | `#9B1C1C` | `#F08A84` | Échec |
| Information | `--info` | `#1E3A5F` | `#8AB4F8` | Information neutre |

### Contrastes calculés

| Couple | Clair | Sombre |
|---|---|---|
| Encre sur fond | 14,2:1 | 15,8:1 |
| Encre secondaire sur fond | 6,5:1 | 8,9:1 |
| Accent sur fond | 5,2:1 | 7,9:1 |
| Texte sur accent | 6,1:1 | 7,2:1 |
| Succès / avertissement / erreur sur surface | 7,6 / 7,4 / 8,2:1 | — |

**Touches colorées** (`IconTile`, tons `coral`, `sky`, `gold`, `green`, `navy`) : la palette des objets, pour
distinguer les chiffres clés. Elles sont décoratives ; le libellé de la carte porte toujours le sens.

**Règle :** les états sémantiques (succès, avertissement, erreur) ont leurs propres tokens et sont toujours
doublés d'un libellé ou d'une icône.

---

## 3. Typographie

Une seule famille : **Bricolage Grotesque** (variable, licence OFL), hébergée dans `src/assets/fonts`.
Aucune seconde police : textes à taper, touches, codes et identifiants l'utilisent aussi. Chiffres qui défilent : `tabular-nums`.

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
| Relief des cartes et panneaux | tranche de 3 px + ombre portée douce (`--surface-shadow`) |
| Carte cliquable au survol | se soulève de 4 px (`lift`) ; une carte non cliquable ne bouge pas |
| Bouton | touche de clavier : tranche de 4 px, s'enfonce de 3 px à l'appui (`key`) |
| Champ | ombre intérieure : il est creux |
| Panneau dans une carte | à plat : jamais d'ombre sur une ombre |
| Transition | 110–300 ms |
| Apparition de page | 4 px + fondu, 240 ms, une seule fois au montage (`.enter-fade`) |
| Animation en boucle | aucune |
| `prefers-reduced-motion` | respecté globalement |

Seul le changement de route utilise `.enter-fade`, pour accompagner la navigation.
Aucune animation ne tourne en boucle.

### Récit au défilement (GSAP, décembre 2026)

Décision du 17 décembre 2026 : l'accueil et le guide utilisent GSAP pour **raconter**, pas pour
décorer. Cette règle remplace l'ancienne interdiction de tout effet au scroll. L'espace connecté
reste sans récit au défilement ; il a seulement des « moments » (voir plus bas).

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

### Moments de réussite (espace connecté)

Une animation courte (moins de 2 s, une seule fois) accompagne une action réussie, jamais une
simple consultation. Ni confettis, ni son, ni blocage : les boutons restent utilisables tout de suite.

| Moment | Ce qui bouge | Fichier |
|---|---|---|
| Leçon validée | coche tracée, barre du cours qui avance d'un cran | `LessonReader.jsx` |
| Quiz corrigé | score qui monte, barre qui se remplit | `ExerciseRunner.jsx` |
| Bilan de frappe | étoiles gagnées une à une, record | `TypingExercise.jsx` |
| Badge débloqué | carte en haut de l'écran, jusqu'à fermeture ou changement de page | `BadgeUnlock.jsx` |

- Passer par `useMoment` (`src/lib/moments.js`). Le balisage décrit l'état final ; GSAP est
  préchargé en tâche de fond et, s'il manque, l'état final s'affiche sans attendre.
- `prefers-reduced-motion` : état final direct, GSAP n'est pas téléchargé.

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
| Carte | `src/components/ui/Card.jsx` | statique, interactive (`lift`) |
| Raccourci | `src/components/ui/ActionCard.jsx` | objet de la page visée, titre, phrase, « En direct » |
| Carte de cours | `src/components/ui/CourseCard.jsx` | catalogue, éditeur, tableau de bord formateur |
| Touche d'icône | `src/components/ui/IconTile.jsx` | 5 tons, 2 tailles |
| Panneau | classes `panel` et `panel-list` | tableaux, formulaires ; listes à filets |
| Résultat d'exercice | `src/components/staff/ResultRow.jsx` | suivi en direct, activité récente |
| Dialogue | `src/components/ui/Dialog.jsx` | focus piégé, Échap, clic extérieur, focus restauré |
| Statut | `src/components/ui/StatusBadge.jsx` | succès, avertissement, information, erreur, neutre |
| État vide | `src/components/ui/EmptyState.jsx` | icône, titre, description, action |
| Statistique | `src/components/ui/StatCard.jsx` | valeur, unité, ton, complément, chargement (tiret), lien |
| Progression | `src/components/ui/ProgressBar.jsx` | 5 variantes, 3 tailles, `role="progressbar"` |
| Squelette | `src/components/Skeleton.jsx` | statique, sans pulsation |
| Navigation | `src/components/ui/NavItem.jsx` | onglet, pastille de sidebar, barre mobile, `aria-current` |
| Thème | `src/components/ThemeToggle.jsx` | clair/sombre, `aria-pressed`, cible 44 px |

### Espaces connectés — shell

- **Apprenant** : en-tête statique (filet bas, sans flou ni transparence) ;
  navigation principale `Tableau de bord · Cours · Résultats` ; recherche à partir de `sm` ;
  barre mobile pleine largeur collée au bord bas (pas de dock flottant).
- **Admin / formateur** : barre latérale bleu nuit dans les deux thèmes (`sidebar`), menus groupés ; la page
  active porte un repère d'accent au bord et une icône d'accent. Icônes, logo et avatar partagent le même axe
  vertical. Compte (thème, mot de passe, déconnexion) dans un menu en bas. Complète à partir de `lg`, réductible en icônes (choix mémorisé) ;
  icônes seules sur tablette ; tiroir sur téléphone, avec une top bar de 64 px.
- Les menus déroulants (notifications, profil, recherche) sont opaques, à filet, ombre basse,
  et n'utilisent jamais `backdrop-filter`.
- Même ordre sur les trois tableaux de bord : en-tête avec objet, (reprise pour l'apprenant), chiffres clés
  (`StatCard`), raccourcis (`ActionCard`), puis activité.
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
- `index.html` : Bricolage Grotesque remplace Sora + Inter ; `theme-color` passe au papier.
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
| Familles de police | **1** |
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
