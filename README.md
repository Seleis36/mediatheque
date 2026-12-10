# Médiathèque : TP final React

Catalogue de médiathèque : React 19 + TypeScript, Vite, Zod, TanStack Query, React Router,
Zustand, React Hook Form, Tailwind CSS 4 et shadcn/ui, tests Vitest + Testing Library + MSW,
et Playwright pour le bout en bout.

Réponses aux questions du sujet : [`REPONSES.md`](REPONSES.md). Un commit par étape (`git log`).

## Lancer

Node ≥ 22.12.

```sh
npm install
npm run db:reset   # crée db.json à partir de db.seed.json
npm run api        # terminal 1 : API json-server sur http://localhost:3001
npm run dev        # terminal 2 : application sur http://localhost:5173
```

Options de l'API : `npm run api -- --delay 1500`, `--jitter 2000`, `--file db-corrompu.json`.

Comptes : `lea@mediatheque.fr` / `lea`, `tom@mediatheque.fr` / `tom`,
`admin@mediatheque.fr` / `admin` (administration).

## Vérifier

```sh
npm run typecheck
npm run lint
npm run build
npm run test:run               # Vitest, sans API
npm run test:e2e               # Playwright, avec le Chrome installé (réinitialise db.json)
node scripts/check-db.ts [fichier]
```

## Organisation

```
src/
├─ main.tsx
├─ app/          App, routeur, QueryClient, layout, erreurs de route
├─ features/
│  ├─ books/     catalogue, fiche, nouveautés, administration (API publique : index.ts)
│  ├─ auth/      session (Zustand), connexion, RequireAuth
│  ├─ loans/     mes emprunts, compteur
│  └─ theme/     thème clair / sombre
├─ shared/       http, format, composants d'interface (shadcn/ui), sans dépendance aux features
└─ test/         MSW (mini json-server en mémoire), setup, renderApp
e2e/             parcours Playwright
```
