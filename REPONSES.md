# TP final « Médiathèque » : réponses

Dépôt : https://github.com/Seleis36/mediatheque

Chaque étape a son commit (`git log --oneline`). Les expérimentations marquées **[vérifié]** ont été
rejouées pour de bon (ligne de commande, tests Vitest ou Playwright), avec le code remis en état
ensuite. Les autres décrivent le comportement que le code et les bibliothèques produisent, à revoir
dans le navigateur (DevTools) pendant la démonstration.

Lancer le projet : voir `README.md` (`npm run db:reset`, `npm run api`, `npm run dev`).

---

## Étape 0 : créer le projet

### Expérimentations

- **E0.1 [vérifié]** La page s'affiche quand même : en développement, Vite retire les types sans
  les vérifier. `npm run typecheck` échoue avec
  `TS2322: Type 'string' is not assignable to type 'number'`. `npm run build` échoue aussi, parce
  que `tsc -b` passe avant `vite build`. Lancé seul, `vite build` réussit.
- **E0.2** `import.meta.env.API_URL` vaut `undefined`, avant comme après le redémarrage : Vite
  n'expose au code client que les variables qui commencent par `VITE_`. Après le redémarrage,
  `VITE_API_URL` n'existe plus non plus, donc les requêtes partent vers `undefined/books`.
- **E0.3** Avec `strictPort`, le second `npm run dev` s'arrête sur l'erreur « Port 5173 is already in
  use ». Sans `strictPort`, Vite prend 5174 sans prévenir : on peut alors tester un vieux serveur
  sans s'en rendre compte, et les URL notées ailleurs (5173) ne pointent plus au bon endroit.
- **E0.4** `http://localhost:3001/users` comme `http://localhost:5173/api/users` répondent
  `403 {"error":"forbidden"}` : le proxy est transparent. Le `POST /api/login` répond
  `200 {"id":"u2","email":…,"name":"Léa Martin","role":"member"}`, sans le mot de passe. La requête
  part en `text/plain`, faute d'en-tête `Content-Type`, mais le serveur lit quand même le corps.
- **E0.5** La durée se lit dans la colonne « Time » de l'onglet Réseau, et en détail dans l'onglet
  « Timing » de la requête (« Waiting for server response », environ 2 s).

### Questions

**Q0.1** Avec le proxy, le navigateur appelle la même origine (`localhost:5173`) : la politique
same-origin ne s'applique pas, donc pas de CORS ni de requête préliminaire `OPTIONS`. Le code
n'utilise que des URL relatives (`/api/...`), qui marcheront telles quelles en production. Le proxy
de Vite n'existe qu'en développement. En production, il faut l'un ou l'autre :
- un reverse proxy (nginx, Caddy, Cloudflare…) qui sert les fichiers de `dist/` et relaie `/api`
  vers le backend (même origine, sans CORS) ;
- ou une API sur un autre domaine, qui envoie les bons en-têtes CORS, avec `VITE_API_URL` réglé sur
  son URL absolue au moment du build.

**Q0.2** Deux outils résolvent les imports, chacun de son côté. Vite (le bundler) doit savoir sur
quel fichier pointe `@/…` pour construire l'application. TypeScript (`tsc` et l'éditeur) doit le
savoir pour vérifier les types. Sans l'alias dans Vite : le typecheck passe, mais `npm run dev` et le
build échouent sur « Failed to resolve import "@/…" ». Sans l'alias dans le tsconfig : l'application
marche, mais `tsc` et l'éditeur signalent « Cannot find module '@/…' » et perdent les types.

**Q0.3** Le critère : le paquet est-il nécessaire au code qui s'exécute dans le navigateur ?
- `dependencies` : `react` et `zod` (embarqués dans le bundle, exécutés au runtime).
- `devDependencies` : `json-server` (un faux backend, outil de développement) et `tailwindcss`
  (il génère un CSS statique au build, rien de Tailwind n'est exécuté chez l'utilisateur).

Pour une SPA, tout finit de toute façon dans le bundle. La distinction compte quand même pour
`npm ci --omit=dev` (images de production), pour les audits de sécurité et pour la lisibilité.

**Q0.4** `vite build` transpile sans rien vérifier : il retire les annotations de type et produit le
bundle, même quand les types sont faux (E0.1). `tsc -b` vérifie tout le projet (application, et
configuration Node via les références) et fait échouer le build à la moindre erreur de type. Un
build qui passe garantit donc que le code typechecke.

**Q0.5** Non. Toute variable `VITE_*` est recopiée en clair dans le JavaScript envoyé au navigateur :
n'importe qui peut la lire dans les DevTools ou dans `dist/assets/*.js`, et s'en servir à nos frais.
Un secret ne doit jamais quitter le serveur. Il faut passer par un backend (ou une fonction serverless)
qui garde la clé, appelle le service payant, et contrôle les appels (authentification, quotas).

---

## Étape 1 : le domaine, typé et validé

### Expérimentations

- **E1.1 [vérifié]** La ligne de `GENRE_LABELS` signale l'oubli :
  `TS2741: Property 'poesie' is missing in type … but required in type 'Record<…| "poesie" |…, string>'`.
  Plus tard, `GENRE_COLORS` le signale aussi, ainsi que chaque indexation `GENRE_LABELS[genre]`.
- **E1.2 [vérifié]** `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.`
  L'option `erasableSyntaxOnly` refuse la syntaxe TypeScript qui produit du code au runtime (`enum`,
  `namespace`, propriétés de paramètre), pour que les types puissent être retirés tels quels (c'est
  ce que font Node et Vite).
- **E1.3 [vérifié]** Sans `as const`, `GENRES` est un `string[]` et `Genre` devient `string`. Chaque
  `GENRE_LABELS[genre]` casse alors (`TS7053: Element implicitly has an 'any' type because expression
  of type 'string' can't be used to index type '{ roman: string; … }'`, dans BookForm, CatalogFilters
  et GenreBadge). Le `satisfies Record<Genre, string>` ne protège plus rien.
- **E1.4 [vérifié]** Dans `db-corrompu.json`, le livre n°2 a `"year": "1857"` : une chaîne, pas un
  nombre. `z.number("Année obligatoire")` rejette une valeur du mauvais type (`invalid_type`) avec le
  message personnalisé, et Zod ne convertit pas. Les deux autres livres refusés : n°5
  (`"genre": "poesie"` → « Genre inconnu ») et n°10 (pas d'`author` → « Auteur obligatoire »).
- **E1.5 [vérifié]** `"2025-12-31"`. `toISOString()` convertit en UTC : 0 h 30 à Paris (UTC+1) le
  1er janvier, c'est 23 h 30 UTC le 31 décembre. C'est pour cela que `toIsoDate` lit les composantes
  locales.
- **E1.6** `parse({})` lève une `ZodError`, alors que `safeParse({})` renvoie
  `{ success: false, error }`. On utilise `parse` quand une donnée invalide est un bug qui doit
  remonter, ou quand le schéma ne peut pas échouer (`CatalogSearchSchema` et ses `.catch`).
  `safeParse` sert aux frontières où une donnée invalide est attendue et doit être traitée : réponse
  de l'API, localStorage, formulaire, script `check-db`.

### Questions

**Q1.1** `Book` est inféré du schéma : `z.infer<typeof BookSchema>`. La forme de la donnée n'est
écrite qu'une fois, dans le schéma, qui donne à la fois le type statique et la validation au
runtime. Au module 2, on écrivait le type `Card` puis, à la main, le prédicat `isCard` qui vérifiait
la même chose : deux sources de vérité, qui pouvaient diverger sans que rien ne le signale.

**Q1.2** `BookInputSchema` décrit ce que l'utilisateur saisit, `BookSchema` ce que le serveur
renvoie : le même livre, plus ce que le serveur gère. Le formulaire ne doit jamais envoyer `id`
(attribué par le serveur), `borrowedBy` ni `dueDate` : ces champs viennent du processus d'emprunt et
pas d'une saisie. D'ailleurs, `server.mjs` les écrase au `POST`.

**Q1.3** JSON n'a pas de type date : `JSON.stringify(new Date())` produit une chaîne, et
`JSON.parse` ne refabrique pas de `Date`. Surtout, `"2026-12-09"` est une date de calendrier, pas un
instant. Un objet `Date` représente un instant précis et se décale d'un fuseau horaire à l'autre
(E1.5). La chaîne ISO est sans ambiguïté, se compare dans l'ordre alphabétique, et se valide avec
`z.iso.date()`.

**Q1.4** Construire un `Intl.DateTimeFormat` coûte cher (chargement et résolution des données de
locale). Créé une fois au chargement du module, le formateur est réutilisé à chaque appel et à
chaque rendu. `new Date("2026-12-09")` désigne minuit **UTC**. Formatée dans le fuseau de
l'utilisateur, cette date afficherait « 8 décembre » à l'ouest de Greenwich (Amériques). Avec
`timeZone: "UTC"`, on affiche la date du calendrier, la même partout.

**Q1.5** Non. `Record<string, string>` accepte n'importe quel ensemble de clés : un genre oublié ou
une clé en trop (`poesie`) passent sans erreur. En plus, l'annotation **élargit** le type de
l'objet : on perd les clés littérales. `GENRE_LABELS.sff` (faute de frappe) compile, `keyof
typeof GENRE_LABELS` devient `string`, l'autocomplétion disparaît. `satisfies` vérifie la conformité
sans élargir : on garde le type précis inféré.

---

## Étape 2 : composants et listes

### Expérimentations

- **E2.1 [vérifié]** La console affiche « Each child in a list should have a unique "key" prop ».
  `npm run lint` signale :
  `warning react(jsx-key): Missing "key" prop for element in iterator`.
- **E2.2** La page affiche un **0**. `[].length && …` vaut `0`, et React affiche les nombres (il
  n'ignore que `false`, `null` et `undefined`). Correction : `books.length > 0 && …`, ou un ternaire.
- **E2.3** En développement, plusieurs astérisques par titre. Les objets de `SAMPLE_BOOKS` sont
  partagés, donc la mutation s'accumule à chaque rendu, et le StrictMode rend chaque composant deux
  fois (justement pour révéler ce genre d'impureté). Les rechargements HMR en ajoutent encore. En
  production, un rendu donne un astérisque, mais tout nouveau rendu en ajoute un. Un rendu doit être
  pur : on ne modifie jamais les props.
- **E2.4** TypeScript : `Property 'bookCard' does not exist on type 'JSX.IntrinsicElements'`. Un nom
  en minuscule désigne une balise HTML, pas un composant. Au module 1, en JavaScript, le navigateur
  créait un élément inconnu `<bookcard>`, vide, avec seulement un avertissement « The tag
  <bookCard> is unrecognized in this browser ».
- **E2.5** TypeScript refuse : `Property 'children' is missing in type '{ title: string; }'`. C'est
  le comportement voulu : un panneau sans contenu est une erreur, et la prop obligatoire la fait
  remarquer à la compilation.

### Questions

**Q2.1** À l'étape 2 : **6 composants** (fonctions) : `App`, `Panel`, `BookGrid`, `BookCard`,
`GenreBadge`, `Availability`. **6 instances** de `BookCard`, une par livre. Côté **éléments** (les
objets que décrit le JSX), chaque carte donne `<article>`, `<h2>`, `<GenreBadge>` → `<span>`, `<p>`
(auteur), `<Availability>` → `<p>`, soit 5 éléments DOM. En tout : 6 × 5 = 30, plus le conteneur
d'`App`, `<section>` et `<h1>` de `Panel`, et la grille de `BookGrid`, soit **34 éléments DOM**.
L'arbre React compte en plus les éléments de composant (`<Panel>`, `<BookGrid>`, 6 `<BookCard>`,
6 `<GenreBadge>`, 6 `<Availability>`), soit 54 éléments au total.

**Q2.2** Le composant déclare exactement ce qu'il utilise. On peut donc l'appeler avec n'importe quel
objet qui a ces deux champs, sans fabriquer un `Book` complet :
`<Availability book={{ borrowedBy: null, dueDate: null }} />` dans un test ou une story, ou avec une
réponse partielle de l'API (une liste d'emprunts qui ne renverrait que ces champs). Cela documente
aussi la dépendance : changer `title` ne peut pas affecter `Availability`.

**Q2.3** La `key` identifie l'**instance** d'un rendu à l'autre. L'index désigne une position, pas un
livre : après un tri ou un filtre, la position 0 contient un autre livre, et React réutilise
l'instance (et son state, comme `showDetails`) pour le mauvais livre (E3.3). `book.id` est stable et
unique.

**Q2.4** Ce sont des préfixes de breakpoint Tailwind, pensés mobile-first : sans préfixe, une seule
colonne ; à partir de 640 px (`sm:`), 2 colonnes ; à partir de 1024 px (`lg:`), 4 colonnes.

---

## Étape 3 : state, événements, valeurs dérivées

### Expérimentations

- **E3.1** Le clic ne fait rien. Une variable locale est recréée à `false` à chaque rendu (rien ne la
  conserve entre les rendus), et la modifier ne demande aucun nouveau rendu à React.
- **E3.2** L'**ancienne** valeur. `filters` est l'instantané du rendu courant, et `onChange` ne fait
  que programmer une mise à jour, qui produira un nouveau rendu avec une nouvelle valeur.
- **E3.3** C'est la carte qui se retrouve en **première position** qui est ouverte, donc un autre
  livre. Avec `key={index}`, l'instance n°0 (et son `showDetails = true`) est conservée et reçoit
  simplement un autre `book` en props.
- **E3.4** Deux rendus à chaque frappe : un premier avec l'ancienne liste filtrée (un rendu
  incohérent, pendant lequel le compteur et la liste ne correspondent pas aux filtres), puis un second
  après le `setState` de l'effet. Le linter signale `set-state-in-effect`. Deux raisons de refuser ce
  code : un rendu en trop, avec une image incohérente, et une deuxième source de vérité qui peut se
  désynchroniser (plus de code, plus de bugs). Une valeur dérivée se calcule pendant le rendu.
- **E3.5** L'affichage initial est identique. Taper « du » change le nombre de cartes, et React lève
  « Rendered fewer hooks than expected ». Appelés comme des fonctions, les `useState` de chaque
  `BookCard` deviennent des hooks de `BookGrid`, dont le nombre varie d'un rendu à l'autre : la règle
  des hooks est violée.
- **E3.6** Le badge « Memo ✨ » apparaît à côté des composants compilés. Sans le plugin, il
  disparaît : les composants ne sont plus mémoïsés automatiquement.

### Questions

**Q3.1** Les filtres servent à `App` pour calculer la liste visible et le compteur, et à
`CatalogFilters` pour les afficher. On place le state au plus proche ancêtre commun, et le
composant enfant devient contrôlé. Si le state vivait dans `CatalogFilters`, `App` ne pourrait plus
filtrer, sauf à recopier la valeur via un callback et un second state (deux sources de vérité). Le
passage des filtres dans l'URL (étape 7) serait aussi impossible.

**Q3.2** C'est un état d'interface propre à une carte, dont personne d'autre n'a besoin. Le garder
local rend chaque carte indépendante et évite que tout `App` (et toutes les cartes) se rende à chaque
clic.

**Q3.3** La forme fonctionnelle calcule le nouvel état à partir de l'état **au moment où la mise à
jour s'applique**. `{ ...filters, ...changes }` part de l'instantané capturé au rendu. Ce serait faux
si deux mises à jour partaient avant le rendu suivant (`onChange({ genre })` puis
`onChange({ sort })` dans le même événement : la seconde écraserait la première), ou si le callback
était appelé plus tard, depuis un timer ou une promesse. Je suis tombé exactement sur ce cas au
bonus B1 : le debounce appelait un `onChange` capturé avant un changement de genre et réécrivait
l'ancien genre dans l'URL, ce que le test Vitest a détecté.

**Q3.4** `as Genre` affirme au compilateur quelque chose qu'il ne vérifie pas. Une valeur inconnue
(`"poesie"`) entrerait dans le state avec le type `Genre` : `GENRE_LABELS[genre]` vaudrait
`undefined`, le filtre ne trouverait plus rien et la valeur finirait par partir vers le serveur.
`parseGenre` vérifie la valeur au runtime et retombe sur `"tous"`.

---

## Étape 4 : charger à la main

### Expérimentations

- **E4.1** Deux requêtes `books` en développement : le StrictMode monte, démonte puis remonte chaque
  composant pour vérifier que les effets savent se nettoyer, donc l'effet s'exécute deux fois. Ce
  n'est pas un bug (cela n'arrive qu'en développement). Le drapeau `ignore` fait ignorer la réponse
  de la première exécution, dont le nettoyage a été appelé.
- **E4.2** TypeScript refuse : une fonction `async` renvoie une `Promise`, alors qu'un effet doit
  renvoyer une fonction de nettoyage ou `undefined`
  (`Argument of type '() => Promise<void>' is not assignable to parameter of type 'EffectCallback'`).
  React appelle ce nettoyage de façon synchrone : on écrit une fonction `async` **dans** l'effet, ou
  une chaîne de `.then`.
- **E4.3** Sans `ignore`, les réponses arrivent dans le désordre et la dernière arrivée l'emporte :
  le `<select>` affiche « Essai » et la grille les livres de science-fiction. Avec `ignore`, seule la
  réponse du genre courant est appliquée.
- **E4.4** `/bookz` → 404, donc une `HttpError` affichée par `ErrorView` (« Le serveur a répondu
  404 »). Sans le test `!response.ok`, le corps de l'erreur serait passé au schéma, qui
  échouerait : on verrait le message trompeur « Réponse inattendue du serveur ».
- **E4.5** L'écran affiche « Réponse inattendue du serveur » : `z.array(BookSchema)` rejette tout le
  tableau dès qu'un livre est invalide. La console affiche le `prettifyError`, avec les mêmes trois
  erreurs que `check-db.ts` (chemins `[1].year`, `[4].genre`, `[9].author`).
- **E4.6** Le linter (règle `react/exhaustive-deps`, activée à l'étape 8) signale la dépendance
  manquante. L'application ne recharge plus quand le genre change : la grille reste sur le premier
  genre.

### Questions

**Q4.1** Avec trois states indépendants, des combinaisons absurdes deviennent possibles :
`isLoading: true` avec une `error` et des `books` en même temps, ou `success` sans livres. L'union
discriminée n'autorise qu'un état à la fois, et TypeScript n'autorise `state.books` que dans la
branche `status === "success"` (narrowing).

**Q4.2** La règle reproche un `setState` **synchrone** dans le corps de l'effet. Il déclenche un
rendu en cascade (rendu, commit, effet, `setState`, nouveau rendu), et ce state pourrait souvent
être dérivé ou mis à jour dans l'événement qui en est la cause. C'est le signe qu'on gère à la main
un cycle de chargement, ce que fait une bibliothèque comme TanStack Query.

**Q4.3** Oui : la requête repart et « Chargement… » réapparaît, rien n'est mis en cache. Il manque :
un cache par clé (genre), la déduplication de requêtes identiques, l'affichage des anciennes données
pendant le rechargement (stale-while-revalidate), les retries avec backoff, l'annulation
(`AbortController`), le rechargement au retour sur l'onglet ou à la reconnexion, le ramasse-miettes,
le partage d'une même donnée entre composants, l'invalidation après une mutation et des devtools.

**Q4.4** L'écran décide quoi afficher selon le statut et le code métier, ce qu'un `Error` générique
ne permet pas :
- la fiche : un 404 donne « Ce livre n'existe pas. » (une 404 de route) ;
- la connexion : un 401 donne « E-mail ou mot de passe incorrect. » ;
- l'emprunt : un 409 `already_borrowed` ou `loan_limit` donne un message propre à chaque cas ;
- l'ajout : un 409 `isbn_taken` affiche l'erreur sur le champ ISBN.

---

## Étape 5 : TanStack Query

### Expérimentations

- **E5.1** Changer de genre ne relance rien : la clé `["books","list"]` ne change pas, donc tous les
  genres partagent **une seule** entrée (on voit toujours la première liste). Une seule entrée dans
  les devtools.
- **E5.2** 4 requêtes (une, puis 3 retries) en environ 7 s (backoff exponentiel 1 s, 2 s, 4 s) avant
  le message d'erreur. Les options `retry` et `retryDelay` règlent ce comportement.
- **E5.3** Pas de « Chargement… » au retour sur « sf » : la donnée en cache s'affiche tout de suite.
  Avec le `staleTime` par défaut (0), l'entrée est `stale` : une requête part en arrière-plan
  (`fetching`), puis l'entrée redevient `fresh`. Avec le `staleTime: 10_000` du projet, aucune
  requête ne part si on revient en moins de 10 s.
- **E5.4** Au retour sur l'onglet, les requêtes actives et `stale` repartent (`refetchOnWindowFocus`).
  Avec `staleTime: 10_000`, rien ne part si la donnée a moins de 10 s. J'ai gardé ce réglage, qui
  sert aussi au préchargement (E9.2).
- **E5.5** Une seule requête : `BookTotal` et le catalogue utilisent la même clé
  (`byGenre("tous")`). Query déduplique et les deux observateurs partagent la même entrée.
- **E5.6** Non. Chaque réponse est rangée sous sa propre clé, et le composant n'affiche que l'entrée
  de la clé courante. Une réponse en retard remplit le cache du genre précédent sans s'afficher.

### Questions

**Q5.1** TanStack Query s'en charge. Le drapeau `ignore` : l'observateur est abonné à la clé
courante, et une réponse pour une ancienne clé va dans sa propre entrée. L'union : `status`,
`isPending`, `isError` et `isSuccess`, avec le même narrowing sur `data`. Le compteur `attempt` :
`refetch()` (et les retries automatiques).

**Q5.2** `isPending` : aucune donnée en cache pour cette clé (premier chargement). `isFetching` : une
requête est en cours, y compris un rechargement en arrière-plan alors que des données sont
affichées. Au retour sur « sf » (E5.3) : `isPending` est faux (donnée en cache) et `isFetching` est
vrai pendant le rechargement en arrière-plan si la donnée est `stale`.

**Q5.3** `staleTime` : la durée pendant laquelle une donnée est considérée fraîche (pas de
rechargement au montage, au focus ni à la reconnexion). `gcTime` : la durée pendant laquelle une
entrée **sans observateur** reste en cache avant d'être supprimée (5 min par défaut). Un long
`staleTime` serait dangereux pour la disponibilité d'un livre (`borrowedBy`) ou le nombre
d'emprunts : un autre lecteur peut emprunter le livre entre-temps, et on afficherait « Disponible »
à tort (heureusement, le serveur refuse avec un 409).

**Q5.4** La clé et la fonction sont définies ensemble, une seule fois : pas de clé mal recopiée ni de
clé qui ne correspond pas à sa fonction. `queryOptions` **type** la clé : `getQueryData`,
`setQueryData` et `invalidateQueries` connaissent le type de la donnée. La même définition sert à
`useQuery`, `useSuspenseQuery`, `prefetchQuery` et `ensureQueryData` (loader), et la hiérarchie
`all()` permet d'invalider toute la feature d'un coup.

---

## Étape 6 : React Router

### Expérimentations

- **E6.1** Avec `<a href>`, le clic recharge tout le document (une requête de type « Doc » apparaît),
  le JavaScript est réexécuté et le cache de Query est vidé : les devtools repartent de zéro. Avec
  `Link`, la navigation se fait côté client, sans requête de document.
- **E6.2** On ne voit que l'en-tête : `<Outlet />` est l'endroit où le layout affiche la route
  enfant.
- **E6.3** `string | undefined`. React Router ne sait pas, au niveau des types, dans quelle route le
  composant est monté (il pourrait l'être dans une route sans `:bookId`), et une URL ne contient que
  des chaînes. Seul le mode framework, avec sa génération de types, fait mieux.
- **E6.4** Dans les deux cas, on revient sur « Tous les genres ». Le state des filtres vivait dans
  `CatalogPage`, qui est démonté pendant qu'on regarde la fiche, et il n'était pas dans l'URL.
- **E6.5** Non : la fiche est encore en cache (dans le `gcTime`) et s'affiche tout de suite, avec un
  rechargement en arrière-plan si elle est `stale`.

### Questions

**Q6.1** Pour `/catalogue/12` : la route racine `/` (`RootLayout` : en-tête, puis `<Outlet />`), puis
son enfant `catalogue/:bookId` (`BookPage`, avec `bookId = "12"`), affiché dans l'`Outlet`. Depuis
l'étape 9, une route sans `path` s'intercale entre les deux. Elle n'affiche rien elle-même, mais
porte l'`errorElement` qui montre les erreurs sous l'en-tête.

**Q6.2** Le routeur garde un état (location, données des loaders, navigation en cours) et écoute
l'historique. Recréé à chaque rendu, il perdrait cet état, se réabonnerait et relancerait les
loaders. Il doit aussi exister **avant** le rendu, puisque les loaders démarrent avant les
composants. (La fabrique `createRoutes` permet aux tests de créer le leur.)

**Q6.3** `NavLink` est un `Link` qui sait s'il correspond à l'URL courante : `isActive` pour la
classe, et `aria-current="page"` automatiquement. `Link` est un vrai `<a href>`, déclaratif
(ouverture dans un nouvel onglet, lecteurs d'écran, survol). `useNavigate` navigue par programme,
après une action (après la connexion, après la création d'un livre). On ne l'utilise pas pour un
simple lien.

**Q6.4** `replace` remplace l'entrée courante de l'historique au lieu d'en empiler une nouvelle.
Sans lui : l'historique contient `/` puis `/catalogue`, le bouton précédent ramène sur `/`, qui
redirige aussitôt vers `/catalogue`. L'utilisateur est piégé et ne peut pas revenir sur le site
précédent.

---

## Étape 7 : l'URL est un état, la pagination par le serveur

### Expérimentations

- **E7.1** Le nouvel onglet affiche exactement les mêmes filtres et la même page. Pour E6.4, le
  bouton précédent du navigateur restaure maintenant les filtres. Le lien « <- Retour au catalogue »
  pointe toujours vers `/catalogue` sans paramètres, donc il remet les filtres à zéro (on pourrait
  utiliser `navigate(-1)` quand on vient du catalogue).
- **E7.2** On voit le catalogue par défaut (tous les genres, tri par titre, page 1) : chaque valeur
  invalide est remplacée par `.catch`, et l'application ne plante pas. Sans le `.catch` de `genre`,
  `parse` lève une `ZodError` pendant le rendu : c'est l'`errorElement` (`RouteError` → `ErrorView`)
  qui s'affiche.
- **E7.3** Avec `replace: true`, la recherche ne crée pas d'entrée : le bouton précédent ramène à la
  page d'avant. Avec `replace: false`, chaque lettre crée une entrée, et précédent efface une lettre à
  la fois. Je préfère `replace` pour une saisie : l'historique doit contenir des étapes de
  navigation, pas des frappes.
- **E7.4** Avec `keepPreviousData`, l'ancienne page reste affichée (en transparence) jusqu'à
  l'arrivée de la nouvelle : pas de saut de mise en page. Sans, « Chargement… » remplace la grille
  pendant 800 ms, la page rétrécit, puis la nouvelle grille apparaît.
- **E7.5** Toutes les combinaisons de filtres partagent la même entrée : changer de genre, de page
  ou de recherche n'a plus aucun effet. C'est plus grave qu'à l'étape 5, parce que la pagination et
  la recherche sont **aussi** cassées, sans aucun message d'erreur. **[vérifié]** (E14.3) : trois
  tests échouent.
- **E7.6** Sans debounce : une requête par lettre (9 pour « fondation »), dont seule la dernière est
  utile. **[vérifié]** Avec le bonus B1 (debounce de 300 ms), le test « la recherche n'envoie qu'une
  requête » montre qu'il ne part plus que la requête initiale et celle de « fondation ».

### Questions

**Q7.1** L'URL est une entrée externe, même si l'application l'écrit. L'utilisateur peut la modifier
à la main ou partager un lien ; un favori peut dater d'une ancienne version (paramètre renommé,
genre supprimé) ; un lien malveillant peut être fabriqué. Le schéma garantit un objet typé et valide,
quoi qu'il arrive, sans plantage.

**Q7.2** La page courante n'a de sens que pour l'ancien filtre : avec moins de résultats, la page 3
n'existe peut-être plus, et l'utilisateur verrait une page vide. Après un changement de critère, on
attend aussi les premiers résultats.

**Q7.3** Côté client : un filtrage instantané, sans réseau, qui marche hors ligne, et un serveur
simple. Côté serveur : on ne transfère qu'une page, la mémoire et le temps restent constants quelle
que soit la taille du catalogue, et on peut trier ou filtrer sur des données jamais chargées. Le
client suffit tant que la liste entière se télécharge vite, soit quelques centaines à un ou deux
milliers de petits objets (de l'ordre de quelques centaines de Ko). Au-delà, ou dès que le volume
peut grandir sans limite, il faut paginer côté serveur.

**Q7.4** Chaque frappe change la clé. La nouvelle clé n'a pas de donnée, donc le composant
**suspend** : le fallback de `<Suspense>` remplacerait tout le catalogue (filtres compris) à chaque
lettre. Le champ de recherche serait démonté et perdrait le focus, et `placeholderData` ne
s'applique pas aux requêtes Suspense (sauf en enveloppant chaque changement dans une transition).

---

## Étape 8 : ranger par feature

### Expérimentations

- **E8.1 [vérifié]** `error eslint(no-restricted-imports): '@/features/books' import is restricted from
  being used by a pattern. help: shared/ ne dépend d'aucune feature`.
- **E8.2 [vérifié]** Avec le `.oxlintrc.json` du sujet, oxlint **ne signalait pas**
  `@/features/books/api/queries` : dans oxlint, le motif `@/features/*/*` ne couvre que deux niveaux
  (`@/features/books/search` était bien refusé, mais pas `…/api/queries`). ESLint, avec la sémantique
  gitignore, accepte aussi les chemins plus profonds. J'ai ajouté `@/features/*/**` dans le groupe,
  et l'import est maintenant refusé avec « Importer une autre feature par son index.ts ». La
  correction : `import { bookQueries } from "@/features/books"`.
- **E8.3 [vérifié]** Refusé (même message) : la règle s'applique à tout fichier de
  `src/features/**`, sans savoir qu'il s'agit de la même feature. Elle impose donc les chemins
  relatifs à l'intérieur d'une feature. On distingue ainsi d'un coup d'œil un import interne (`../`)
  d'une dépendance externe (`@/`), et on peut renommer ou déplacer le dossier sans toucher à ses
  imports internes.

### Questions

**Q8.1** Tout ce qui concerne une fonctionnalité est au même endroit. On comprend la feature en
ouvrant un dossier, on la modifie sans parcourir toute l'arborescence, et on la **supprime** en
effaçant son dossier et ses routes. Avec `components/`, `hooks/` et `api/` à la racine, une
fonctionnalité est éparpillée sur plusieurs dossiers, et on ne sait jamais si un fichier sert encore
à quelqu'un.

**Q8.2** `shared/` est la couche basse, générique, réutilisée par toutes les features. S'il
dépendait d'une feature, on aurait des cycles (feature → shared → feature), et `shared/` ne serait
plus réutilisable ni extractible. Il deviendrait un fourre-tout qui couple tout à tout.

**Q8.3** La règle `no-restricted-imports` interdit d'importer `@/features/x/…` depuis une autre
feature : on ne passe que par `index.ts`, qui est l'API publique. Tant que les exports de l'index
restent les mêmes, l'intérieur (`api/books.ts`) peut changer librement, et le linter refuse tout
contournement par alias. (Limite : un chemin relatif `../books/api/...` depuis une autre feature
échappe à la règle.)

---

## Étape 9 : charger avec la navigation, Suspense et erreurs

### Expérimentations

- **E9.1** À l'étape 6, la nouvelle page s'affichait tout de suite avec « Chargement du livre… », et
  la requête ne partait qu'**après** le rendu. Avec le loader, la requête part **au clic**, avant tout
  rendu. L'ancienne page reste affichée avec la barre fine en haut, puis la fiche apparaît d'un coup,
  complète.
- **E9.2** Le survol envoie `GET /api/books/:id` (préchargement). Un clic dans la seconde n'envoie
  rien de plus : la donnée est fraîche, et `ensureQueryData` la prend dans le cache. 20 s plus tard,
  la donnée est `stale` (le `staleTime` est de 10 s) : le survol relance une requête, et la page
  montée recharge en arrière-plan. C'est le réglage `staleTime` du QueryClient qui fait la
  différence.
- **E9.3** « boom » s'affiche dans un `ErrorView` **sous l'en-tête** : c'est l'`errorElement` de la
  route sans `path`. Sans cet `errorElement`, l'erreur remonte à celui de la racine, qui remplace
  **tout** le layout : l'en-tête et la navigation disparaissent.
- **E9.4** La page fonctionne : `useSuspenseQuery` suspend, et le `<Suspense>` de `RootLayout`
  affiche le spinner. On a perdu : le démarrage au clic (retour à la cascade rendu puis requête),
  l'ancienne page gardée pendant l'attente, et la conversion du 404 en « Page introuvable » (on
  obtient une erreur générique).

### Questions

**Q9.1**
- `useEffect` : après le rendu **et** l'affichage (rendu, commit, effet, `fetch`) ;
- `useQuery` : au montage du composant, donc encore après le téléchargement du code et le rendu de
  la route, mais en profitant du cache et de la déduplication ;
- loader : au **début de la navigation**, avant le rendu de la route, en parallèle du chargement du
  code. C'est le plus tôt possible (et même au survol, avec le préchargement).

**Q9.2** Le cache est partagé. Le loader, le préchargement au survol, la page et les mutations
utilisent la même entrée. Après un emprunt, `invalidateQueries` recharge la fiche et la page se met
à jour toute seule. Avec `useLoaderData`, on aurait un instantané, figé jusqu'à une revalidation du
routeur, et un second cache sans `staleTime`, sans déduplication ni invalidation fine. Il faudrait
penser à revalider le routeur après chaque mutation.

**Q9.3** `Book`, et non `Book | undefined`. Tant que la donnée manque, le hook suspend (il lève une
promesse attrapée par `<Suspense>`). En cas d'erreur, il lève l'erreur vers l'error boundary. Le
composant ne s'exécute jusqu'au bout qu'avec une donnée en succès.

**Q9.4** La clé du catalogue change à chaque filtre, page ou lettre : avec `useQuery` et
`keepPreviousData`, on garde l'ancienne liste affichée au lieu de tout remplacer par un spinner
(Q7.4). La fiche, elle, est chargée par le loader avant d'être affichée : `useSuspenseQuery` ne
suspend jamais en pratique, et il simplifie le composant (une `data` toujours définie, pas de
branches chargement et erreur). Les erreurs, comme le 404, passent par l'`errorElement` de la route.

---

## Étape 10 : l'état global, la session et le thème

### Expérimentations

- **E10.1** Le sélecteur renvoie un **nouvel objet** à chaque appel, donc l'instantané « change »
  toujours. React avertit « The result of getSnapshot should be cached to avoid an infinite loop »,
  puis plante sur « Maximum update depth exceeded ». `useShallow` compare les champs de l'objet un
  par un et renvoie la même référence quand ils n'ont pas changé.
- **E10.2** `mediatheque-auth` contient
  `{"state":{"user":{"id":"u2","email":"lea@mediatheque.fr","name":"Léa Martin","role":"member"}},"version":0}`.
  Avec `"admin"`, le lien « Administration » apparaît et `/admin` s'ouvre : on peut même créer un
  livre, car le `POST /books` de l'API n'est pas protégé. L'API devrait authentifier chaque requête
  (session ou jeton signé) et vérifier le rôle **côté serveur**. Le rôle stocké côté client ne sert
  qu'à l'affichage.
- **E10.3** La session est perdue (déconnexion) : `"superadmin"` ne passe pas `UserSchema`, donc le
  `merge` du store (`PersistedAuthSchema.safeParse(persisted)`) ignore la valeur stockée et garde
  l'état initial (`user: null`).
- **E10.4** Le champ e-mail se vide : avec React 19, un `<form action={…}>` réinitialise ses champs
  non contrôlés quand l'action se termine. `defaultValue={state.email}` fait revenir la saisie.
- **E10.5** Non. `useFormStatus` lit le statut du `<form>` **parent** du composant qui l'appelle.
  Appelé dans `LoginPage`, qui rend le formulaire mais n'est pas dedans, il vaut toujours
  `pending: false`.
- **E10.6** On arrive sur `/catalogue` : `safeRedirect` n'accepte qu'un chemin interne (vérifié aussi
  par le test « refuse une redirection vers un autre site »). Ce test évite une **redirection
  ouverte** : un lien de connexion légitime, envoyé par un attaquant, qui renverrait après connexion
  vers un faux site (hameçonnage). `//evil.com` et `/\evil.com` sont aussi refusés.

### Questions

**Q10.1** Le thème est un **état client** pur (une préférence d'interface). L'utilisateur connecté
est un état de session, côté client, global à toute l'application. Zustand plutôt qu'un Context,
pour trois raisons :
- avec des sélecteurs, seuls les composants qui lisent la valeur modifiée se rendent à nouveau (un
  Context fait se rendre tous ses consommateurs) ;
- le store est utilisable hors de React (`useAuthStore.setState` dans les tests, `getState` dans un
  loader) ;
- le middleware `persist` est fourni, et aucun Provider n'est nécessaire.

**Q10.2** N'importe quel script de l'origine peut écrire dans le localStorage : l'utilisateur dans
les DevTools, une extension, une faille XSS, ou une ancienne version de l'application qui stockait
une autre forme de donnée. Sans validation, l'application peut planter ou se retrouver dans un état
incohérent (E10.3). Valider ne rend pas la donnée **sûre** pour autant (E10.2) : l'autorisation se
décide côté serveur.

**Q10.3** Dans un **cookie `httpOnly`** (et `Secure`, `SameSite=Lax` ou `Strict`). Il n'est pas
lisible en JavaScript : une faille XSS ne peut pas voler le jeton, alors que le localStorage est
lisible par n'importe quel script de la page. Le cookie est envoyé automatiquement, donc il faut se
protéger du CSRF (`SameSite`, jeton anti-CSRF). On ne garde dans le localStorage que des
informations d'affichage, non sensibles.

**Q10.4** Le formulaire de connexion a deux champs, aucune validation client compliquée et une seule
erreur, globale, renvoyée par le serveur. Les Actions de React 19 suffisent : `useActionState` pour
l'état et l'erreur, `useFormStatus` pour l'attente, un `FormData` natif, aucune dépendance, et le
formulaire marche comme un vrai `<form>`. React Hook Form se justifie quand il y a beaucoup de
champs, une validation champ par champ et des erreurs serveur à placer sur les champs (étape 12).

**Q10.5** Oui. Il **synchronise** le store avec un système extérieur à React : la classe de
`<html>`, qui est hors de l'arbre rendu par React. C'est exactement le rôle d'un effet. En E3.4,
l'effet copiait une valeur dérivée d'un state dans un autre state : aucun système externe, cette
valeur devait se calculer pendant le rendu.

---

## Étape 11 : emprunter et rendre, les mutations

### Expérimentations

- **E11.1** L'emprunt réussit, mais l'écran ne le sait pas : la fiche affiche encore « Disponible »
  et le bouton « Emprunter », le compteur de l'en-tête ne bouge pas, et « Mes emprunts » ne liste pas
  le livre. Cela dure jusqu'à un rechargement déclenché par autre chose (retour sur l'onglet, nouveau
  montage), et seulement une fois la donnée `stale` (10 s ici).
- **E11.2** Le message « Quelqu'un vient d'emprunter ce livre. » s'affiche, mais la fiche dit encore
  « Disponible » : on n'invalide qu'en cas de succès. Avec `onSettled`, on invalide aussi après
  l'échec : la fiche se recharge et affiche « Emprunté, retour prévu le 31 décembre 2026 ».
- **E11.3** Avec `--delay 2000`, le livre disparaît **tout de suite** (mise à jour optimiste), et le
  serveur confirme 2 s plus tard. API arrêtée : il disparaît, puis revient quand la requête échoue
  (le proxy répond par une erreur), avec le message « Le retour a échoué : le livre est revenu dans la
  liste. » **[vérifié]** par le test « si le retour échoue, le livre revient dans la liste ».
- **E11.4** Le livre ne revient pas. `onSettled` invalide la liste, mais le rechargement échoue
  aussi (API arrêtée), et le cache garde la liste optimiste. `onSettled` ne remet la vérité qu'à
  condition que le serveur réponde, et après un aller-retour. `onError` restaure tout de suite la
  photo prise avant la modification.
- **E11.5** `splice` modifie le tableau **en place**, et ce tableau est celui que `previous` désigne.
  La « photo » est donc modifiée elle aussi, et le retour arrière restaure une liste où le livre a
  déjà disparu. Comme la référence ne change pas, React et Query ne voient même aucun changement.
  C'est le principe d'**immutabilité** du module 1 : on crée un nouveau tableau (`filter`).
- **E11.6** Deux `PATCH` partent. Le premier réussit, le second reçoit 409 `already_borrowed`, et
  l'écran affiche « Quelqu'un vient d'emprunter ce livre. » alors que c'est nous qui l'avons emprunté.

### Questions

**Q11.1** C'est un **état serveur** : la vérité est dans la base, et elle peut changer ailleurs (un
autre onglet, un retour, un bibliothécaire). Dans un store, ce serait une copie à tenir à jour à la
main. Avec `useQuery(bookQueries.borrowedBy(id))`, le compteur partage le cache et se met à jour
quand on invalide les clés après un emprunt ou un retour.

**Q11.2** `invalidateQueries` compare par **préfixe** : toutes les entrées dont la clé commence par
`["books"]` sont concernées (chaque liste filtrée, chaque fiche, `borrowedBy`, `newest`). Toutes sont
marquées `stale`, mais seules les **actives** (qui ont un observateur monté : la page affichée, le
`LoanCount` de l'en-tête) sont rechargées tout de suite. Les autres le seront à leur prochaine
utilisation.

**Q11.3** Le retour réussit presque toujours (on rend un livre qu'on a), et un éventuel retour
arrière ne surprend pas. L'emprunt, lui, est souvent refusé pour des **règles métier** que seul le
serveur connaît (`already_borrowed`, `loan_limit`). Afficher « emprunté » puis annuler serait
trompeur, et c'est un engagement que l'utilisateur doit voir confirmé.

**Q11.4** `cancelQueries` annule un rechargement de la liste déjà en vol (après un focus ou une
invalidation précédente). Sans lui, la réponse de cette ancienne requête, où le livre est encore
présent, pourrait arriver **après** la mise à jour optimiste et l'écraser : le livre réapparaîtrait,
puis disparaîtrait de nouveau au `onSettled` (clignotement, état faux entre les deux).

**Q11.5** Le serveur renvoie un code stable, lisible par la machine, et le client choisit le message.
Avantages :
- la langue et la traduction (i18n) relèvent de l'interface ;
- le message est adapté au contexte (« Cet ISBN est déjà au catalogue » placé **sur le champ**) ;
- on peut retoucher un texte sans redéployer le backend ;
- un test peut s'appuyer sur le code, qui ne casse pas quand on reformule une phrase.

---

## Étape 12 : le formulaire d'administration

### Expérimentations

- **E12.1** « Année obligatoire ». Sans `valueAsNumber`, la valeur d'un `<input>` est toujours une
  chaîne (`"1991"`), et `z.number()` la rejette avec son message de type, comme le `"1857"` de E1.4.
- **E12.2** ISBN existant : « Cet ISBN est déjà au catalogue », que le **serveur** produit (409
  `isbn_taken`) et que le client traduit sur le champ. `9782253063338` : « Clé de contrôle invalide »,
  produit par le **client** (le `refine` de Zod), sans aucune requête. **[vérifié]** par les tests
  `schemas.test.ts` et `AdminPage.test.tsx`.
- **E12.3** Non. `mutate` rend la main tout de suite : `onSubmit` se termine, `isSubmitting` repasse
  à `false` et le bouton est réactivé pendant l'envoi. Un double clic envoie deux `POST` (le second
  reçoit `isbn_taken`), et les erreurs ne passent plus par le `try` (pas de `setError`).
- **E12.4** Dans le formulaire, les champs sont **non contrôlés** (`register` pose une `ref`) : une
  frappe ne fait se rendre aucun composant React (`BookForm` ne se rend que si `formState` ou les
  erreurs changent). Dans la recherche, le champ est **contrôlé** : `CatalogFilters` se rend à chaque
  frappe, puis, une fois l'URL mise à jour, `CatalogPage`, la grille et les cartes.
- **E12.5** Un fichier `AdminPage-[hash].js` (avec React Hook Form, Zod resolver, Dialog) est
  téléchargé à la première ouverture de `/admin` (au build : un chunk séparé d'environ 83 Ko).
  Pas pour Léa : `RequireAuth` rend `<Navigate>` avant `AdminPage`, et le `lazy()` ne se déclenche
  jamais.
- **E12.6** Le focus va dans le champ : le `<label htmlFor>` est relié à l'`id` généré par `useId`.
  Après une erreur, le champ porte `aria-invalid="true"` et `aria-describedby="«id»-error"`. Les
  lecteurs d'écran annoncent alors le champ comme invalide et lisent le message d'erreur.
  **[vérifié]** par `toHaveAccessibleDescription("Titre obligatoire")`.

### Questions

**Q12.1** **Un seul fichier** : `features/books/api/schemas.ts` (`.min(1500, …)`). Le type
`BookInput`, la validation du formulaire (`zodResolver`) et la validation des réponses de l'API
(`BookSchema` étend `BookInputSchema`) en découlent. Attention, justement parce que les réponses
de l'API sont validées par le même schéma : un livre déjà en base avec une année comprise entre 1450
et 1499 ferait échouer la liste entière. Il faut alors assouplir `BookSchema` (ou migrer les
données). Le serveur doit aussi appliquer la nouvelle règle de son côté.

**Q12.2** La validation côté client est une aide à la saisie, pas une sécurité : on la contourne
avec `curl`, les DevTools, un JavaScript modifié ou un autre client. Le serveur est la seule
autorité. L'unicité dépend de **toutes** les données, au moment exact de l'écriture : le client n'a
pas la liste complète, et deux administrateurs peuvent ajouter le même ISBN en même temps. Seul le
serveur, qui voit la base de façon atomique, peut trancher.

**Q12.3** Pour la connexion, les Actions de React 19 (voir Q10.4) : deux champs, une erreur globale,
aucune dépendance, l'attente gérée par `useFormStatus`. Pour l'ajout de livre, React Hook Form :
cinq champs typés, une validation par schéma champ par champ, une conversion numérique
(`valueAsNumber`), des erreurs serveur placées sur un champ (`setError("isbn")`) ou globales
(`root`), `isSubmitting`, et des champs non contrôlés qui ne provoquent aucun rendu à chaque frappe.

---

## Étape 13 : style et composants, Tailwind et shadcn/ui

### Expérimentations

- **E13.1** Le contenu de la modale est rendu dans un **portail**, à la fin de `<body>`, hors de
  `#root`. Le contexte passe quand même : il suit l'arbre **React**, pas l'arbre du DOM. Pour React,
  le portail reste un enfant de `AdminPage`, donc des Providers (`QueryClientProvider`, routeur).
- **E13.2** Le focus reste **piégé** dans la modale : Tab fait le tour des champs, du bouton
  d'envoi et du bouton de fermeture. Échap ferme la modale, et le focus revient sur le bouton
  déclencheur « Nouveau livre ».
- **E13.3** La fausse modale ne couvre que la boîte de 80 px, coupée : un ancêtre avec `transform`
  devient le bloc conteneur des éléments `fixed`, et `overflow-hidden` les coupe. Avec
  `createPortal(…, document.body)`, elle couvre tout l'écran, car elle n'a plus cet ancêtre.
- **E13.4** `cn(...)` donne `"text-sm px-4"` : tailwind-merge retire `px-2`, qui entre en conflit.
  La concaténation donne `"px-2 text-sm px-4"`, et les **deux** classes s'appliquent. Laquelle
  gagne dépend de l'ordre des règles dans **la feuille CSS** générée, pas de l'ordre dans
  l'attribut `class`. Ici `px-4` gagne parce qu'il est généré après `px-2`, mais `"px-4 …" + "
  px-2"` n'appliquerait pas `px-2` comme on s'y attendrait.
- **E13.5** À faire dans Chrome (onglet Lighthouse). Points déjà traités dans le code : labels reliés
  à tous les champs, `aria-label` sur le bouton de thème (une icône seule), `aria-expanded` sur
  « Plus d'infos », `role="status"` et `role="alert"`, `color-scheme: dark` pour les contrôles natifs
  en thème sombre.

### Questions

**Q13.1** Avantage : le code est à nous, on le modifie librement. J'ai par exemple adapté le
`Toaster` de sonner pour qu'il prenne le thème de notre store Zustand au lieu de `next-themes`. On
n'embarque que les composants utilisés, et aucune montée de version d'une bibliothèque ne casse
l'interface. Inconvénient : pas de mises à jour automatiques. Les correctifs (accessibilité,
sécurité) et les évolutions de shadcn sont à reporter à la main, et ce code est à maintenir et à
tester.

**Q13.2** Radix (headless) fournit le **comportement** et l'**accessibilité** : gestion du focus,
clavier, attributs ARIA, portail, fermeture par Échap. Il ne fournit aucun style, qu'on écrit
soi-même (ici avec Tailwind). MUI est un kit complet de composants déjà stylés, avec son design
system (Material) : on démarre vite, mais il est plus difficile de s'en éloigner visuellement (on se
bat avec son thème et ses surcharges), et le bundle est plus lourd.

**Q13.3** Le CSS-in-JS au runtime calcule et injecte les styles **pendant le rendu**, dans le
navigateur : coût en JavaScript et en temps de rendu, bundle plus gros, recalcul des styles. Il
s'accorde mal avec le streaming SSR, les React Server Components (qui n'exécutent pas de contexte
côté client) et le rendu concurrent. Tailwind génère au **build** un fichier CSS statique, à partir
des classes trouvées dans le code : au runtime, il ne reste que des chaînes de classes, sans aucun
coût.

---

## Étape 14 : les tests

`npm run test:run` : 9 fichiers, **46 tests**, en environ 3 s, sans API lancée. En plus,
`npm run test:e2e` (Playwright, bonus B3) joue 3 parcours sur la vraie API.

### Expérimentations

- **E14.1 [vérifié]** « affiche une erreur 500 et permet de réessayer » échoue. Avec `retry` par
  défaut, Query refait 3 essais avec backoff (1 s, 2 s, 4 s) avant de passer en erreur, ce qui
  dépasse le délai de 1 s de `findByRole`.
- **E14.2** `getByRole` cherche **tout de suite** et lève une erreur : les données arrivent de façon
  asynchrone (MSW, puis rendu), et l'élément n'est pas encore là. `findByRole` réessaie jusqu'à 1 s.
- **E14.3 [vérifié]** Trois tests échouent : « filtre par genre… », « cherche par titre… » et « la
  recherche n'envoie qu'une requête… ». Ce sont des tests d'**intégration** qui vérifient un
  comportement visible : ils attrapent un bug de clé de cache qu'aucun test unitaire de `queries.ts`
  n'aurait vu.
- **E14.4** MSW refuse la requête non gérée : « intercepted a request without a matching request
  handler: POST …/api/login » (avec l'option `onUnhandledFrame: "error"`), et la connexion échoue.
  Les tests de `LoginPage` échouent avec ce message explicite, au lieu d'une erreur réseau obscure.
- **E14.5 [vérifié]** Avec `TZ: "Europe/Paris"` : 3 tests de `format.test.ts` échouent (`addDays`
  sans modifier la date, le passage à l'heure d'été, `toIsoDate` à 0 h 30). Sans `env.TZ`, et avec
  `TZ=UTC` : **les 9 passent**, et le bug devient invisible. Fixer le fuseau des tests rend le
  résultat identique sur tous les postes (et sur la CI, souvent en UTC).
- **E14.6** Les handlers ajoutés avec `server.use(...)` restent actifs : les tests suivants
  recevraient aussi des 500 (ou un `PATCH` qui ne répond jamais), et leurs résultats dépendraient de
  l'ordre d'exécution. Pour ma part, j'ai mis `{ once: true }` sur le handler 500 du catalogue, mais
  ceux des emprunts fuiraient.

### Questions

**Q14.1** MSW intercepte au niveau **réseau**. Le test exécute donc le vrai `http.ts` (en-têtes,
lecture du corps, conversion des statuts en `HttpError`, validation Zod des réponses), le vrai
`books.ts` (construction de l'URL et des paramètres) et le vrai cache de Query. Avec `vi.mock`, tout
cela serait remplacé et donc non testé. Les tests seraient aussi liés aux noms des fonctions
internes : un refactoring les casserait sans changer le comportement.

**Q14.2** Rôles et labels, c'est ce que perçoivent l'utilisateur et les technologies d'assistance.
Le test vérifie donc aussi l'accessibilité (un champ sans label est introuvable) et ne dépend pas
des détails d'implémentation. Une classe CSS change à chaque retouche de style, et un `data-testid`
est invisible pour l'utilisateur : le test passerait même si le bouton n'avait plus de nom
accessible.

**Q14.3** Pour isoler les tests. Un cache partagé servirait des données d'un test précédent (pas de
requête, donc pas de handler sollicité, ou des données périmées après une mutation), et les tests
dépendraient de leur ordre. Un client neuf permet aussi de régler `retry: false` pour les tests, sans
toucher à la configuration de production.

**Q14.4**
- Tests unitaires (fonctions pures, sans DOM) : `format.test.ts`, `schemas.test.ts`,
  `search.test.ts`.
- Tests d'intégration (toute l'application montée avec routeur, Query, store et réseau simulé par
  MSW) : `CatalogPage`, `BookPage`, `NewBooksPage`, `LoginPage`, `AdminPage`, `LoansPage`.
- Ce qui reste pour le bout en bout : le vrai navigateur et le vrai serveur. Proxy Vite,
  comportement réel de json-server (format de pagination, règles métier de `server.mjs`), données
  qui survivent à un rechargement, mise en page et CSS réels, portails et focus dans un vrai
  navigateur, chargement des chunks à la demande, plusieurs navigateurs. C'est l'objet du bonus B3
  (`e2e/emprunt.spec.ts`).

---

## Étape 15 : bonus réalisés

- **B1 Recherche fluide** : la saisie est gardée dans un state local, et l'URL n'est écrite qu'après
  300 ms sans frappe. Si l'URL change autrement (précédent ou suivant), la saisie est resynchronisée
  pendant le rendu, sans effet. Pour « fondation » : 9 requêtes avant, 1 après (test Vitest).
  Premier essai faux : le minuteur appelait un `onChange` capturé avant un changement de genre, et
  le `setParams((prev) => …)` de React Router, qui part de cet ancien rendu, réécrivait l'ancien
  genre. Le test « cherche par titre » l'a détecté, et je l'ai corrigé avec un effet qui dépend de
  `onChange`.
- **B2 Liste infinie** : la page « Nouveautés » (`/nouveautes`) utilise `useInfiniteQuery` (paquets
  de `VITE_PAGE_SIZE`, tri `-year`) et un bouton « Charger plus ».
- **B3 Bout en bout** : Playwright (`npm run test:e2e`, avec le Chrome installé sur le poste). Trois
  parcours : Tom emprunte « Fondation », le retrouve dans « Mes emprunts » (le compteur passe de 2 à
  3) et le rend ; filtres et pagination du catalogue ; ajout d'un livre par l'administratrice. Les
  données sont réinitialisées avant chaque test.
- **B4 Notifications** : `sonner` (via shadcn), avec des toasts après un emprunt, un retour et un
  ajout. Le composant a été adapté pour lire le thème de notre store au lieu de `next-themes`.
- **B5 Pluriels** : `formatCount` avec `Intl.PluralRules("fr-FR")`. `new
  Intl.PluralRules("fr").select(0)` vaut `"one"` : en français, on écrit « 0 livre ». En anglais,
  `select(0)` vaut `"other"` (« 0 books »). Le code `n > 1 ? "s" : ""` tombait juste par chance en
  français, mais serait faux en anglais.

Non réalisés : B6 (monitoring) et B7 (MSW dans le navigateur).

## Écarts par rapport à l'énoncé

- `.oxlintrc.json` : ajout de `@/features/*/**` (et de `@/features/**` pour `shared/`), voir E8.2.
- `BookInputSchema` : les messages personnalisés s'appliquent aussi aux champs **absents**
  (`z.string("Titre obligatoire")`), et la règle « 13 chiffres » est en `abort: true`. Sans cela, un
  ISBN trop court recevait aussi « Clé de contrôle invalide ».
- `CatalogPage` passe la valeur **brute** de `q` au champ de recherche : relue à travers le schéma
  (`trim`), elle avalerait l'espace tapé entre deux mots.
- `staleTime: 10_000` est gardé dans le QueryClient de l'application (E5.4, E9.2).
