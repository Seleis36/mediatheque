# TP final « Médiathèque » : réponses

Dépôt : https://github.com/Seleis36/mediatheque

Il y a un commit par étape (`git log --oneline`). Les expérimentations marquées **(vérifié)** ont
été refaites pour de vrai : en ligne de commande, avec les tests Vitest ou avec Playwright. Pour les
autres, j'explique ce qui doit se passer. On peut le revoir dans le navigateur avec les DevTools.

Pour lancer le projet, voir le `README.md`.

---

## Étape 0 : créer le projet

### Expérimentations

- **E0.1 (vérifié)** La page s'affiche quand même. En développement, Vite enlève les types sans les
  vérifier. `npm run typecheck` signale l'erreur (`TS2322`). `npm run build` échoue aussi, car il
  lance `tsc -b` avant `vite build`.
- **E0.2** `import.meta.env.API_URL` vaut `undefined`, avant et après le redémarrage. Vite ne donne au
  navigateur que les variables qui commencent par `VITE_`.
- **E0.3** Avec `strictPort`, le second serveur s'arrête : le port 5173 est déjà pris. Sans
  `strictPort`, Vite prend le port 5174 sans rien dire. On risque alors de tester le mauvais serveur.
- **E0.4** Les deux adresses répondent `403` : le proxy transmet la réponse telle quelle. La connexion
  répond `200` avec l'utilisateur, mais sans le mot de passe.
- **E0.5** La durée se lit dans la colonne « Time » de l'onglet Réseau, ou dans l'onglet « Timing »
  de la requête. On voit environ 2 secondes.

### Questions

**Q0.1** Avec le proxy, le navigateur appelle la même adresse que la page. Il n'y a donc pas de
problème de CORS. Le code n'utilise que des adresses relatives (`/api/...`), qui marcheront aussi en
production. En production, le proxy de Vite n'existe plus. Il faut alors un serveur web (nginx, par
exemple) qui renvoie `/api` vers le backend. Autre solution : une API qui accepte le CORS, avec son
adresse complète dans `VITE_API_URL`.

**Q0.2** Deux outils différents lisent les imports. Vite en a besoin pour construire l'application.
TypeScript en a besoin pour vérifier les types. Si l'alias manque dans Vite, l'application ne démarre
pas (« Failed to resolve import »). S'il manque dans le tsconfig, l'application marche, mais
TypeScript et l'éditeur signalent des erreurs.

**Q0.3** La question à se poser : le code sert-il dans le navigateur, quand l'application tourne ?
- `react` et `zod` : oui, donc `dependencies`.
- `json-server` (un faux backend) et `tailwindcss` (qui produit le CSS au build) : non, ce sont des
  outils, donc `devDependencies`.

**Q0.4** `vite build` seul ne vérifie pas les types : il les enlève, c'est tout. C'est pour cela que
la page de E0.1 marchait malgré l'erreur. `tsc -b` vérifie tout le projet et bloque le build s'il y
a une erreur de type.

**Q0.5** Non. Toute variable `VITE_` est copiée en clair dans le JavaScript envoyé au navigateur.
N'importe qui pourrait lire la clé et l'utiliser à nos frais. Une clé secrète doit rester sur un
serveur, qui appelle le service payant à notre place.

---

## Étape 1 : le domaine, typé et validé

### Expérimentations

- **E1.1 (vérifié)** L'erreur apparaît sur `GENRE_LABELS` : « Property 'poesie' is missing ». Il
  manque le libellé du nouveau genre.
- **E1.2 (vérifié)** Erreur `TS1294`. C'est l'option `erasableSyntaxOnly` qui la produit. Elle interdit
  la syntaxe TypeScript qui génère du code, comme `enum`.
- **E1.3 (vérifié)** Sans `as const`, `Genre` devient un simple `string`. Toutes les lignes
  `GENRE_LABELS[genre]` passent alors en erreur (`TS7053`).
- **E1.4 (vérifié)** Dans le fichier corrompu, l'année du livre n°2 est écrite `"1857"` : c'est du
  texte, pas un nombre. `z.number("Année obligatoire")` refuse un mauvais type avec ce message.
- **E1.5 (vérifié)** Elle renvoie `"2025-12-31"`. `toISOString()` passe en heure UTC, et 0 h 30 à
  Paris, c'est 23 h 30 UTC la veille.
- **E1.6** `parse` lève une erreur, `safeParse` renvoie un objet `{ success: false, error }`. On
  utilise `safeParse` quand une donnée invalide est possible et qu'on veut la gérer (API, formulaire,
  localStorage). On utilise `parse` quand une erreur est un vrai bug.

### Questions

**Q1.1** Le type `Book` est déduit du schéma Zod (`z.infer`). On écrit la forme d'un livre une seule
fois, et on obtient à la fois le type et la vérification. Au module 2, on écrivait le type `Card` et
la fonction `isCard` séparément, et les deux pouvaient ne plus correspondre.

**Q1.2** `BookInputSchema` décrit ce que l'utilisateur saisit. `BookSchema` décrit ce que renvoie le
serveur, avec trois champs en plus. Le formulaire ne doit jamais envoyer `id`, `borrowedBy` ni
`dueDate` : c'est le serveur qui gère ces champs.

**Q1.3** JSON ne connaît pas les dates, seulement du texte et des nombres. Et `"2026-12-09"` est un
jour du calendrier, pas un instant précis. Un objet `Date` est un instant : il peut changer de jour
selon le fuseau horaire (voir E1.5).

**Q1.4** Créer un formateur `Intl` coûte du temps. On le crée donc une seule fois, puis on le
réutilise. Pour `timeZone: "UTC"` : `new Date("2026-12-09")` vaut minuit en UTC. Sans cette option,
un utilisateur en Amérique verrait « 8 décembre ».

**Q1.5** Non, l'oubli n'est plus détecté : `Record<string, string>` accepte n'importe quelles clés.
On perd aussi la liste précise des clés : une faute de frappe comme `GENRE_LABELS.sff` passe sans
erreur. `satisfies` vérifie l'objet sans perdre cette précision.

---

## Étape 2 : composants et listes

### Expérimentations

- **E2.1 (vérifié)** La console signale qu'une liste a besoin d'une `key`. Le linter aussi :
  « Missing "key" prop ».
- **E2.2** La page affiche **0**. `[].length && …` vaut `0`, et React affiche les nombres. Il faut
  écrire `books.length > 0 && …`.
- **E2.3** On voit plusieurs astérisques. En développement, React affiche chaque composant deux fois
  pour repérer ce genre d'erreur, et la modification s'ajoute à chaque fois. Un composant ne doit
  jamais modifier ses props.
- **E2.4** TypeScript dit que `bookCard` n'existe pas. Un nom en minuscules est pris pour une balise
  HTML. En JavaScript (module 1), le navigateur créait une balise inconnue vide.
- **E2.5** TypeScript signale que `children` manque. C'est voulu : un panneau vide serait une erreur.

### Questions

**Q2.1** Il y a 6 composants : `App`, `Panel`, `BookGrid`, `BookCard`, `GenreBadge` et
`Availability`. Il y a 6 instances de `BookCard`, une par livre. Chaque carte affiche 5 éléments HTML
(`article`, `h2`, `span`, deux `p`). Cela fait 30 éléments, plus 4 autour (le conteneur, `section`,
`h1`, la grille), donc 34 éléments HTML.

**Q2.2** `Availability` n'utilise que deux champs, alors il ne demande que ces deux champs. On peut
l'appeler sans avoir un livre complet. Par exemple, dans un test :
`<Availability book={{ borrowedBy: null, dueDate: null }} />`.

**Q2.3** La `key` permet à React de reconnaître chaque carte d'un affichage à l'autre. L'index est
une position, pas un livre : après un tri, la position 0 contient un autre livre. L'état d'une carte
(comme « Plus d'infos » ouvert) passerait alors au mauvais livre (voir E3.3).

**Q2.4** Ce sont des tailles d'écran. Sans préfixe, on a 1 colonne. À partir de 640 px (`sm:`), 2
colonnes. À partir de 1024 px (`lg:`), 4 colonnes.

---

## Étape 3 : state, événements, valeurs dérivées

### Expérimentations

- **E3.1** Le bouton ne fait rien. La variable revient à `false` à chaque affichage. Et la modifier ne
  demande pas à React de réafficher le composant.
- **E3.2** On voit l'**ancienne** valeur. Le state ne change qu'au prochain affichage.
- **E3.3** C'est la carte placée en premier qui est ouverte, donc un autre livre. React garde l'état
  de la « carte n°0 » et lui donne simplement un nouveau livre.
- **E3.4** Il y a deux affichages à chaque frappe au lieu d'un, et le premier montre une liste
  périmée. Le linter le signale (`set-state-in-effect`). On refuse ce code pour deux raisons : un
  affichage inutile, et une deuxième copie des données qui peut devenir fausse.
- **E3.5** Au début, l'affichage est le même. Mais en tapant « du », le nombre de cartes change et
  React plante (« Rendered fewer hooks than expected »). Appeler un composant comme une fonction casse
  la règle des hooks.
- **E3.6** Le badge « Memo ✨ » apparaît quand le React Compiler est actif. Il disparaît sans le
  plugin.

### Questions

**Q3.1** `App` a besoin des filtres pour calculer la liste. `CatalogFilters` en a besoin pour les
afficher. On place donc le state dans le parent commun, `App`. S'il était dans `CatalogFilters`, `App`
ne pourrait plus filtrer la liste.

**Q3.2** Cet état ne concerne qu'une carte, et personne d'autre n'en a besoin. En le gardant dans la
carte, chaque carte reste indépendante.

**Q3.3** La forme avec `previous` part toujours de la valeur la plus récente. `filters`, lui, est la
valeur au moment de l'affichage. La seconde forme est fausse si deux changements arrivent avant le
prochain affichage : le second efface le premier. Elle l'est aussi si le code s'exécute plus tard,
dans un minuteur par exemple. J'ai eu ce bug au bonus B1, et un test l'a trouvé.

**Q3.4** `as Genre` force TypeScript à nous croire, sans rien vérifier. Une valeur inconnue comme
`"poesie"` entrerait dans le state. Le libellé vaudrait `undefined` et le filtre ne trouverait plus
rien. `parseGenre`, lui, vérifie la valeur et prend `"tous"` par défaut.

---

## Étape 4 : charger à la main

### Expérimentations

- **E4.1** On voit deux requêtes. En développement, React lance chaque effet deux fois pour vérifier
  qu'il se nettoie bien. Ce n'est pas un bug. Le drapeau `ignore` fait ignorer la première réponse.
- **E4.2** TypeScript refuse : une fonction `async` renvoie une promesse, alors qu'un effet doit
  renvoyer une fonction de nettoyage (ou rien). On met la fonction `async` **dans** l'effet.
- **E4.3** Sans `ignore`, les réponses arrivent dans le désordre et la dernière gagne. Le menu peut
  afficher « Essai » avec les livres de science-fiction. Avec `ignore`, tout reste cohérent.
- **E4.4** On voit l'erreur 404 du serveur. Sans le test `!response.ok`, on verrait « Réponse
  inattendue du serveur » : un message faux, qui cache la vraie erreur.
- **E4.5** L'écran affiche « Réponse inattendue du serveur ». La console liste les mêmes 3 erreurs que
  `check-db.ts`.
- **E4.6** Le linter signale la dépendance manquante. Quand on change de genre, la liste ne se
  recharge plus.

### Questions

**Q4.1** Avec trois states séparés, on peut avoir des situations absurdes. Par exemple, « en
chargement » et « en erreur » en même temps. L'union n'autorise qu'un état à la fois. En plus,
TypeScript ne laisse lire `books` que dans l'état `success`.

**Q4.2** Appeler `setState` directement dans un effet provoque un affichage de plus. Le linter
rappelle qu'il vaut mieux calculer la valeur, ou la changer dans l'événement qui en est la cause.

**Q4.3** Oui, la requête repart et « Chargement… » réapparaît : rien n'est gardé en mémoire. Il
manque :
- un cache, et l'affichage des anciennes données pendant le rechargement ;
- les nouvelles tentatives en cas d'échec ;
- l'annulation des requêtes ;
- le rechargement quand on revient sur l'onglet ;
- le partage des données entre composants.

**Q4.4** Le statut et le code permettent d'afficher le bon message selon l'erreur :
- fiche d'un livre : 404, « Ce livre n'existe pas. » ;
- connexion : 401, « E-mail ou mot de passe incorrect. » ;
- emprunt : 409 `already_borrowed` ou `loan_limit`, chacun avec son message ;
- ajout d'un livre : 409 `isbn_taken`, affiché sur le champ ISBN.

---

## Étape 5 : TanStack Query

### Expérimentations

- **E5.1** Changer de genre ne fait plus rien : tous les genres partagent la même entrée du cache. Les
  devtools n'en montrent qu'une.
- **E5.2** 4 requêtes partent en 7 secondes environ avant l'erreur (1 essai et 3 nouvelles
  tentatives). On règle cela avec l'option `retry`.
- **E5.3** Pas de « Chargement… » : les données sont en cache. Une requête repart en arrière-plan si
  les données sont « périmées » (stale). Avec le `staleTime` de 10 s du projet, rien ne repart avant
  10 s.
- **E5.4** En revenant sur l'onglet, les données périmées sont rechargées. Avec `staleTime: 10_000`,
  rien ne repart pendant 10 s. J'ai gardé ce réglage.
- **E5.5** Une seule requête part : les deux composants utilisent la même clé et partagent le
  résultat.
- **E5.6** Non. Chaque réponse est rangée sous la clé de son genre, et l'écran n'affiche que la clé
  actuelle.

### Questions

**Q5.1** TanStack Query s'en occupe. Le drapeau `ignore` est remplacé par les clés : chaque réponse va
sous sa propre clé. L'union est remplacée par `isPending`, `isError` et `isSuccess`. Le compteur est
remplacé par `refetch()` et les nouvelles tentatives automatiques.

**Q5.2** `isPending` veut dire : aucune donnée pour l'instant. `isFetching` veut dire : une requête
est en cours, même si on affiche déjà des données. Au retour sur « sf », `isPending` est faux et
`isFetching` peut être vrai (rechargement en arrière-plan).

**Q5.3** `staleTime` : pendant combien de temps une donnée est considérée comme à jour. `gcTime` :
pendant combien de temps on garde une donnée que plus personne n'affiche. Un long `staleTime` serait
dangereux pour la disponibilité d'un livre : quelqu'un d'autre peut l'emprunter entre-temps.

**Q5.4** La clé et la fonction de chargement sont écrites une seule fois, ensemble. Pas de risque de
mal recopier une clé. Le type des données est connu partout. On réutilise la même définition pour
`useQuery`, le préchargement, le loader et l'invalidation.

---

## Étape 6 : React Router

### Expérimentations

- **E6.1** Avec `<a href>`, toute la page se recharge. Le cache de TanStack Query est vidé. Avec
  `Link`, on change de page sans recharger.
- **E6.2** On ne voit plus que l'en-tête. `<Outlet />` est l'endroit où s'affiche la page enfant.
- **E6.3** Le type est `string | undefined`. React Router ne sait pas dans quelle route le composant
  sera utilisé, et une URL ne contient que du texte.
- **E6.4** Dans les deux cas, on revient sur « Tous les genres ». Les filtres étaient dans le state de
  la page, et ce state est perdu quand on la quitte.
- **E6.5** Non : le livre est encore en cache et s'affiche tout de suite.

### Questions

**Q6.1** Deux niveaux correspondent. La route `/` affiche le layout (en-tête et `<Outlet />`). La route
`catalogue/:bookId` affiche la fiche dans l'`Outlet`, avec `bookId = "12"`.

**Q6.2** Le routeur garde des informations (page actuelle, navigation en cours) et surveille
l'historique. S'il était recréé à chaque affichage, il perdrait tout. Il doit aussi exister avant
l'affichage, pour lancer les loaders.

**Q6.3**
- `NavLink` est un `Link` qui sait s'il pointe vers la page actuelle (pour le style du menu).
- `Link` est un vrai lien, sur lequel on clique.
- `useNavigate` sert à changer de page depuis le code, par exemple après une connexion.

**Q6.4** `replace` remplace la page actuelle dans l'historique au lieu d'en ajouter une. Sans lui, le
bouton précédent ramènerait sur `/`, qui renverrait aussitôt sur `/catalogue`. L'utilisateur serait
bloqué.

---

## Étape 7 : l'URL est un état, la pagination par le serveur

### Expérimentations

- **E7.1** Le nouvel onglet affiche les mêmes filtres. Le bouton précédent du navigateur garde
  maintenant les filtres. Le lien « Retour au catalogue », lui, remet les filtres à zéro.
- **E7.2** On voit le catalogue normal : chaque valeur invalide est remplacée par sa valeur par
  défaut. Sans le `.catch` sur `genre`, Zod lève une erreur, et la page d'erreur de la route
  s'affiche.
- **E7.3** Avec `replace: true`, la recherche n'ajoute rien à l'historique. Avec `replace: false`,
  chaque lettre ajoute une page, et le bouton précédent efface une lettre à la fois. Je préfère
  `replace`.
- **E7.4** Avec `keepPreviousData`, l'ancienne page reste affichée (en transparence) jusqu'à
  l'arrivée de la nouvelle. Sans, la grille est remplacée par « Chargement… » et la page saute.
- **E7.5 (vérifié)** Changer de genre, de page ou de recherche ne fait plus rien. C'est plus grave
  qu'à l'étape 5, car la pagination et la recherche sont cassées aussi, sans aucun message. 3 tests
  échouent.
- **E7.6 (vérifié)** Une requête part par lettre : 9 pour « fondation ». Seule la dernière est utile.
  Avec le bonus B1, il n'en part plus qu'une.

### Questions

**Q7.1** L'URL peut être modifiée par n'importe qui : l'utilisateur à la main, un vieux favori, un
lien partagé. Le schéma garantit qu'on obtient toujours des valeurs valides, sans plantage.

**Q7.2** La page 3 de l'ancien filtre n'existe peut-être pas avec le nouveau, et on verrait une page
vide. Et après un nouveau filtre, on veut voir les premiers résultats.

**Q7.3** Côté client, le filtrage est instantané, sans réseau. Côté serveur, on ne télécharge qu'une
page, même si le catalogue est énorme. Le client suffit jusqu'à quelques centaines de livres, peut-être
un ou deux milliers. Au-delà, il faut le serveur.

**Q7.4** Chaque lettre crée une nouvelle clé sans données, donc la page se mettrait en attente.
Tout le catalogue serait remplacé par le spinner à chaque lettre, et le champ de recherche perdrait
le focus.

---

## Étape 8 : ranger par feature

### Expérimentations

- **E8.1 (vérifié)** Le linter affiche une erreur : « shared/ ne dépend d'aucune feature ».
- **E8.2 (vérifié)** Avec la configuration du sujet, oxlint **ne signalait rien** pour
  `@/features/books/api/queries`. Son motif `@/features/*/*` ne couvre que deux niveaux de dossiers.
  J'ai ajouté `@/features/*/**`, et l'erreur apparaît. La correction : importer depuis
  `@/features/books`.
- **E8.3 (vérifié)** L'import est refusé : la règle s'applique à tous les fichiers des features. Avec
  des chemins relatifs, on distingue au premier coup d'œil un import interne (`../`) d'un import
  externe (`@/`). Et on peut renommer le dossier sans toucher à ses imports.

### Questions

**Q8.1** Tout ce qui concerne une fonctionnalité est dans un seul dossier. On la comprend et on la
modifie plus facilement. Pour la supprimer, on efface son dossier et ses routes. Avec des dossiers
par type (`components/`, `hooks/`…), une fonctionnalité est éparpillée partout.

**Q8.2** `shared/` contient du code générique, utilisé par toutes les features. S'il dépendait d'une
feature, on aurait des dépendances en boucle, et `shared/` deviendrait un fourre-tout.

**Q8.3** La règle du linter : depuis une autre feature, on ne peut importer que `index.ts`. Le reste
de la feature est donc privé. On peut le changer librement tant que `index.ts` exporte toujours la
même chose.

---

## Étape 9 : charger avec la navigation, Suspense et erreurs

### Expérimentations

- **E9.1** Avant, la nouvelle page s'affichait avec « Chargement du livre… », puis la requête partait.
  Maintenant, la requête part dès le clic. L'ancienne page reste affichée avec une fine barre en haut,
  puis la fiche arrive complète.
- **E9.2** Survoler le lien lance la requête de la fiche. Un clic juste après n'en relance pas : la
  donnée est en cache et à jour. 20 secondes plus tard, elle est périmée et repart. C'est le réglage
  `staleTime` (10 s) qui fait la différence.
- **E9.3** « boom » s'affiche sous l'en-tête. Sans l'`errorElement` de la route sans `path`, l'erreur
  remplace toute la page, en-tête compris.
- **E9.4** La page marche encore : le `<Suspense>` du layout affiche le spinner. Mais la requête part
  plus tard (après l'affichage), et un livre inexistant ne donne plus « Page introuvable ».

### Questions

**Q9.1**
- Avec `useEffect` : après que le composant s'est affiché.
- Avec `useQuery` : quand le composant s'affiche (mais avec le cache en plus).
- Avec un loader : dès le clic, avant même l'affichage. C'est le plus rapide.

**Q9.2** Avec le cache, tout le monde partage la même donnée : le loader, le préchargement, la page
et les mutations. Après un emprunt, la fiche se met à jour toute seule. Avec `useLoaderData`, la donnée
serait figée jusqu'à un nouveau chargement de la route.

**Q9.3** Le type de `data` est `Book`, jamais `undefined`. Tant que la donnée n'est pas là, le
composant ne s'affiche pas (c'est `<Suspense>` qui attend). En cas d'erreur, c'est la page d'erreur
qui s'affiche.

**Q9.4** Dans le catalogue, la clé change à chaque filtre. Avec `useQuery`, on garde l'ancienne liste
affichée au lieu d'un spinner. Pour la fiche, le loader a déjà chargé la donnée, donc
`useSuspenseQuery` ne bloque pas et simplifie le code.

---

## Étape 10 : l'état global, la session et le thème

### Expérimentations

- **E10.1** Le sélecteur crée un nouvel objet à chaque appel, donc React croit que la valeur change
  sans arrêt. On a un avertissement, puis une boucle infinie. `useShallow` compare le contenu de
  l'objet et évite le problème.
- **E10.2** On y trouve l'utilisateur (id, e-mail, nom, rôle). Avec `"admin"`, le lien
  « Administration » apparaît et on peut ouvrir `/admin`. L'API devrait vérifier l'identité et le rôle
  à chaque requête, côté serveur.
- **E10.3** On est déconnecté : `"superadmin"` n'est pas un rôle valide. C'est la fonction `merge` du
  store qui ignore la valeur invalide.
- **E10.4** Le champ e-mail se vide : React 19 vide le formulaire après l'action. `defaultValue`
  remet l'e-mail.
- **E10.5** Non. `useFormStatus` doit être appelé dans un composant placé **à l'intérieur** du
  formulaire.
- **E10.6 (vérifié)** On arrive sur `/catalogue`. Le test empêche un lien piégé de renvoyer, après la
  connexion, vers un faux site (hameçonnage).

### Questions

**Q10.1** Ce sont des états côté client, communs à toute l'application. Zustand plutôt qu'un Context :
seuls les composants qui lisent la valeur modifiée se réaffichent. On peut aussi utiliser le store en
dehors des composants, par exemple dans les tests. La sauvegarde dans le localStorage est déjà prévue.

**Q10.2** N'importe qui peut écrire dans le localStorage : l'utilisateur, une extension, une ancienne
version de l'application. Si on ne vérifie pas son contenu, l'application peut planter. Mais
attention, la vérification ne remplace pas la sécurité côté serveur (E10.2).

**Q10.3** Dans un cookie `httpOnly`. Le JavaScript ne peut pas le lire, donc un script malveillant ne
peut pas le voler. Le localStorage, lui, est lisible par n'importe quel script de la page.

**Q10.4** Le formulaire de connexion est simple : deux champs et un seul message d'erreur. Les Actions
de React 19 suffisent, sans bibliothèque en plus. React Hook Form est utile pour les gros formulaires,
avec une erreur par champ.

**Q10.5** Oui. L'effet synchronise React avec quelque chose d'extérieur : la classe de la balise
`<html>`. C'est le bon usage d'un effet. En E3.4, il n'y avait rien d'extérieur : on pouvait
simplement calculer la valeur.

---

## Étape 11 : emprunter et rendre, les mutations

### Expérimentations

- **E11.1** L'emprunt marche, mais l'écran ne le montre pas. La fiche dit encore « Disponible » et le
  compteur ne bouge pas. Ça reste faux jusqu'au prochain rechargement des données.
- **E11.2** Le message « Quelqu'un vient d'emprunter ce livre. » s'affiche, mais la fiche dit encore
  « Disponible ». Avec `onSettled`, les données sont rechargées même après l'erreur, et la fiche
  devient juste.
- **E11.3 (vérifié)** Le livre disparaît tout de suite, avant la réponse du serveur. Si le serveur est
  arrêté, le livre revient avec un message d'erreur.
- **E11.4** Le livre ne revient pas : le rechargement échoue aussi, car le serveur est arrêté.
  `onError` remet tout de suite l'ancienne liste. `onSettled` seul ne suffit pas.
- **E11.5** `splice` modifie le tableau d'origine, et notre « photo » aussi, car c'est le même
  tableau. Le retour arrière ne marche plus. C'est le principe d'immutabilité : on crée un nouveau
  tableau au lieu de modifier l'ancien.
- **E11.6** 2 requêtes partent. La seconde reçoit « déjà emprunté », alors que c'est nous qui venons
  de l'emprunter.

### Questions

**Q11.1** C'est une donnée du serveur : elle peut changer ailleurs (autre onglet, autre personne). Dans
un store, ce serait une copie à mettre à jour à la main. Avec TanStack Query, le compteur se met à
jour tout seul après un emprunt ou un retour.

**Q11.2** Toutes les entrées dont la clé commence par `"books"` : les listes, les fiches, les emprunts.
Seules celles qui sont affichées à l'écran sont rechargées tout de suite. Les autres le seront plus
tard, quand on en aura besoin.

**Q11.3** Un retour marche presque toujours, donc on peut l'afficher tout de suite. Un emprunt peut
être refusé par le serveur (livre déjà pris, limite de 3). Afficher « emprunté » puis annuler serait
trompeur.

**Q11.4** `cancelQueries` arrête un rechargement déjà en cours. Sans lui, la réponse de ce
rechargement pourrait arriver après notre modification. Le livre rendu réapparaîtrait alors dans la
liste.

**Q11.5** Le client choisit le texte, la langue et l'endroit où l'afficher (sur un champ, par
exemple). On peut changer un message sans toucher au serveur.

---

## Étape 12 : le formulaire d'administration

### Expérimentations

- **E12.1** On obtient « Année obligatoire ». Sans `valueAsNumber`, l'année est du texte (`"1991"`),
  comme dans E1.4.
- **E12.2 (vérifié)** Un ISBN existant donne « Cet ISBN est déjà au catalogue » : c'est le
  **serveur** qui répond. Une mauvaise clé de contrôle donne « Clé de contrôle invalide » : c'est le
  **client** qui vérifie, sans requête.
- **E12.3** Non : `mutate` n'attend pas la réponse, donc le bouton redevient cliquable tout de suite.
  On risque d'envoyer le livre deux fois.
- **E12.4** Dans le formulaire, presque rien ne se réaffiche : React Hook Form ne passe pas par le
  state. Dans la recherche, le champ, puis la page et la liste, se réaffichent à chaque frappe.
- **E12.5** Un fichier `AdminPage-….js` est téléchargé à la première visite de `/admin`. Pas pour Léa :
  elle est redirigée avant.
- **E12.6 (vérifié)** Le focus va dans le champ, car le label est relié au champ. Après une erreur, le
  champ a `aria-invalid` et `aria-describedby`. Un lecteur d'écran peut ainsi annoncer l'erreur.

### Questions

**Q12.1** Un seul fichier : `schemas.ts`. Le type, le formulaire et la vérification des réponses
utilisent tous ce schéma. Attention : un livre déjà en base avec une année avant 1500 serait alors
refusé à l'affichage.

**Q12.2** On peut contourner le client (avec `curl` ou les DevTools, par exemple). Le serveur doit donc
tout revérifier. Pour l'unicité, il faut connaître tous les livres au moment de l'ajout. Seul le
serveur les connaît.

**Q12.3** Pour la connexion, les Actions de React 19 suffisent : deux champs et une seule erreur. Pour
l'ajout de livre, React Hook Form gère bien cinq champs, une erreur par champ, les erreurs du serveur
sur un champ et la conversion de l'année en nombre.

---

## Étape 13 : style et composants, Tailwind et shadcn/ui

### Expérimentations

- **E13.1** Le contenu de la modale est placé à la fin de `<body>` (un « portail »). Le contexte arrive
  quand même, parce qu'il suit l'arbre des composants React, et non le HTML.
- **E13.2** Le focus reste dans la modale. Avec Échap, la modale se ferme et le focus revient sur le
  bouton « Nouveau livre ».
- **E13.3** La fausse modale reste coincée dans la petite boîte : son parent a un `transform` et un
  `overflow-hidden`. Avec `createPortal`, elle sort de la boîte et couvre tout l'écran.
- **E13.4** `cn` donne `"text-sm px-4"` : il enlève `px-2`, qui entre en conflit. La simple addition
  garde les deux classes. C'est alors l'ordre du fichier CSS qui décide, pas l'ordre écrit dans le
  code.
- **E13.5** J'ai corrigé un problème : la page était déclarée en anglais (`lang="en"`). Elle est
  maintenant en français (`lang="fr"`), avec un vrai titre, « Médiathèque ».

### Questions

**Q13.1** Avantage : le code est à nous, on peut le modifier. Par exemple, j'ai adapté les
notifications (sonner) pour qu'elles utilisent notre thème. Inconvénient : pas de mises à jour
automatiques, il faut les reporter à la main.

**Q13.2** Radix donne le comportement (clavier, focus, accessibilité), mais pas le style. MUI donne des
composants déjà stylés. C'est plus rapide au début, mais plus dur à personnaliser.

**Q13.3** Le CSS-in-JS crée le CSS pendant que l'application tourne, ce qui coûte du temps. Tailwind
crée le CSS une fois pour toutes, au build.

---

## Étape 14 : les tests

`npm run test:run` lance 46 tests en 3 secondes environ, sans API.

### Expérimentations

- **E14.1 (vérifié)** Le test de l'erreur 500 échoue. TanStack Query refait 3 tentatives avant
  d'afficher l'erreur, ce qui prend plus d'une seconde. `findByRole` n'attend qu'une seconde.
- **E14.2** `getByRole` cherche tout de suite et échoue : les données ne sont pas encore arrivées.
  `findByRole`, lui, attend.
- **E14.3 (vérifié)** 3 tests échouent (filtre par genre, recherche, debounce). Les tests vérifient ce
  que voit l'utilisateur. C'est pour cela qu'ils trouvent ce vrai bug.
- **E14.4** MSW signale une requête sans handler (`POST …/api/login`). C'est l'option
  `onUnhandledFrame: "error"` qui produit ce message.
- **E14.5 (vérifié)** Avec l'heure de Paris, 3 tests échouent. Sans l'option et avec `TZ=UTC`, tous
  passent : le bug devient invisible. Fixer le fuseau donne le même résultat sur toutes les machines.
- **E14.6** Un handler ajouté dans un test resterait actif pour les tests suivants. Ils recevraient
  des erreurs 500 et échoueraient selon l'ordre où ils s'exécutent.

### Questions

**Q14.1** Avec MSW, tout notre vrai code s'exécute : `fetch`, la gestion des erreurs, la vérification
Zod, les URL, le cache. Avec `vi.mock`, on remplacerait ce code, qui ne serait donc plus testé.

**Q14.2** C'est ce que voit l'utilisateur (et les lecteurs d'écran). Le test vérifie donc aussi
l'accessibilité. Une classe CSS change souvent, et un `data-testid` n'a aucun sens pour
l'utilisateur.

**Q14.3** Pour que chaque test parte de zéro. Sinon, un test pourrait réutiliser les données d'un
autre, et le résultat dépendrait de l'ordre des tests.

**Q14.4**
- Tests unitaires : `format`, `schemas`, `search` (des fonctions simples).
- Tests d'intégration : les tests des pages, qui affichent toute l'application avec un faux serveur.
- Pour un test de bout en bout, il resterait le vrai navigateur et le vrai serveur : proxy, vraie
  pagination, rechargement de la page, vrai CSS. C'est le bonus B3.

---

## Étape 15 : bonus réalisés

- **B1 Recherche fluide.** L'URL ne change qu'après 300 ms sans frappe. Pour « fondation », il part 1
  requête au lieu de 9.
- **B2 Liste infinie.** Une page « Nouveautés », avec un bouton « Charger plus ».
- **B3 Bout en bout.** Playwright (`npm run test:e2e`). Tom emprunte « Fondation », le retrouve dans
  ses emprunts, puis le rend. Il y a aussi un test du catalogue et un test de l'ajout d'un livre.
- **B4 Notifications.** Un message apparaît après un emprunt, un retour ou un ajout.
- **B5 Pluriels.** Avec `Intl.PluralRules`. En français, `select(0)` vaut `"one"` (on écrit « 0
  livre »). En anglais, il vaut `"other"` (on écrit « 0 books »).

Non faits : B6 et B7.

## Ce que j'ai changé par rapport à l'énoncé

- `.oxlintrc.json` : j'ai ajouté `@/features/*/**`, pour que la règle marche vraiment (voir E8.2).
- ISBN : la vérification de la clé de contrôle s'arrête si l'ISBN n'a pas 13 chiffres. Sinon, on
  avait deux messages d'erreur à la fois.
- Recherche : le champ garde le texte tel qu'il est tapé. Sinon, l'espace entre deux mots
  disparaissait.
- Page HTML : la langue est le français (`lang="fr"`) et le titre est « Médiathèque ».
