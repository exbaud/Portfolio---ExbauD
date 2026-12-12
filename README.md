# Portfolio — GBAGUIDI Exaucé (Ex Baud)

Portfolio personnel de **GBAGUIDI Exaucé (Ex Baud)**, étudiant en cybersécurité à l'IFRI (UAC, Bénin) et *Mobile-First VibeCoder*.

**En ligne sur : <https://exbaud.github.io/>**

Application React + TypeScript construite avec Vite, Tailwind CSS v4 et React Three Fiber, déployée automatiquement sur **GitHub Pages** via GitHub Actions.

## Structure du projet

```
├── index.html                  # Balises SEO / Open Graph / favicon
├── public/
│   ├── favicon.svg             # Favicon (monogramme EB)
│   ├── og-image.jpg            # Image de partage Open Graph (1200×630)
│   ├── 404.html                # Redirection vers la page d'accueil
│   └── assets/                 # Fichiers statiques
├── src/
│   ├── assets/                 # banner.jpg, avatar.png, badge.png (importés par glob)
│   ├── components/             # Composants UI (TopBar, Footer, Modal, scène 3D…)
│   ├── data/portfolio.ts       # ★ TOUT le contenu éditable du site
│   ├── pages/                  # Home, About, Skills, Services, Projects, Hackathons, Contact
│   ├── types/index.ts          # Types TypeScript du contenu
│   └── utils/                  # Résolution d'assets, vCard, palette de commandes…
└── .github/workflows/deploy.yml  # CI : type-check + build + déploiement Pages
```

## Modifier le contenu du site

**Tout le contenu textuel** (identité, navigation, à propos, compétences, services, projets, hackathons, contacts, mentions légales) se trouve dans un seul fichier :

```
src/data/portfolio.ts
```

Ce fichier est typé par `src/types/index.ts` : toute erreur de structure (champ manquant, mauvais type) est détectée par `npm run lint` (type-check TypeScript) avant le build.

Exemples de modifications courantes :

- **Ajouter un projet** → ajouter un objet dans `projectsSection.items` (avec `title`, `url`, `summary`, éventuellement `stack` et `status`).
- **Changer un lien de contact** → modifier l'entrée correspondante dans `links`.
- **Mettre à jour une compétence** → éditer les `groups` de `skillsSection`.

Les images (bannière, avatar, badge) sont dans `src/assets/` et détectées automatiquement par nom de fichier (`banner.*`, `avatar.*`, `badge.*`) — remplacer le fichier suffit.

Après modification, pousser sur `main` : le déploiement est automatique.

## Déploiement GitHub Pages

Le dépôt est publié sur la branche `main` et servi via **GitHub Pages (Source : GitHub Actions)**.

Le workflow `.github/workflows/deploy.yml` s'exécute à chaque push sur `main` :

1. `npx tsc --noEmit` — vérification des types ;
2. `npm run build` — build Vite (sortie dans `dist/`, `base: "./"`) ;
3. `actions/deploy-pages@v4` — publication de `dist/` sur Pages.

Le routage utilise `HashRouter`, donc toutes les URL (`/#/about`, `/#/projects`…) fonctionnent sur GitHub Pages sans configuration serveur, et `public/404.html` renvoie les visiteurs vers l'accueil.

## Développement local

```bash
npm install     # ou: bun install
npm run dev     # serveur de dev sur http://localhost:3000
npm run lint    # type-check TypeScript
npm run build   # build de production dans dist/
npm run preview # prévisualiser le build
```

## Licence

Contenu personnel © GBAGUIDI Exaucé (Ex Baud). Voir la section *Legal & Privacy* du site.
