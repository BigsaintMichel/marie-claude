# Pour Marie-Claude

Expérience web interactive en 3D (Next.js App Router, Three.js / React Three Fiber, Drei, GSAP, Tailwind CSS) avec notifications Telegram.

## Médias (`public/media/`)

Les médias du dossier `public/media/` sont lus automatiquement côté serveur (`src/app/page.tsx`) et triés dans l'ordre naturel/alphabétique (`localeCompare(undefined, { numeric: true })`) selon cet index :

| Index | Fichier attendu | Étape associée |
| --- | --- | --- |
| 0 | Photo 1 (Interview) | Étape 0 — Là où tout a commencé |
| 1 | Photo 2 (Garba politique) | Étape 0 — Là où tout a commencé |
| 2 | Photo 3 (Capture d'écran message) | Étape 2 — Le jour où tu as dit oui |
| 3 | Photo 4 (Cadeau des 1 mois) | Étape 3 — Nos 1 mois |
| 4 | Vidéo 5 (Vidéo coupant le cadeau) | Étape 3 — Nos 1 mois |
| 5 | Photo 6 (Bouquet de fleurs) | Étape 4 — Une attention pour toi |
| 6 | Photo 7 (Sourire) | Étape 5 — Le Final |

Tu peux supprimer tout placeholder dans `public/media/` (actuellement `01-placeholder.jpg`, les 6 autres médias ayant déjà été intégrés dans l'ordre) ou remplacer tous les fichiers par tes 7 fichiers bruts triés dans l'ordre chronologique/numérique.

## Variables d'environnement

Crée un fichier `.env.local` (non commité) ou configure ces variables sur Vercel :

```env
TELEGRAM_BOT_TOKEN="..."
TELEGRAM_CHAT_ID="..."
```

## Développement local

```bash
npm install
npm run dev
```
