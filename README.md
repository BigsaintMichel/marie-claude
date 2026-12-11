# Pour Marie-Claude

Expérience web interactive en 3D romantique (Next.js App Router, Three.js / React Three Fiber, Drei, GSAP, Tailwind CSS) avec notifications Telegram.

## Médias (`public/media/`)

Les médias du dossier `public/media/` sont lus automatiquement côté serveur (`src/app/page.tsx`) et triés dans l'ordre naturel/alphabétique (`localeCompare(b, undefined, { numeric: true })`) selon cet index :

| Index | Fichier | Étape associée |
| --- | --- | --- |
| 0 | `01-garba-politique.jpg` | Chapitre I — Là où tout a commencé |
| 1 | `02-message-oui.png` | Chapitre III — Le jour où tu as dit oui |
| 2 | `03-cadeau-1-mois.jpg` | Chapitre IV — Nos 1 mois |
| 3 | `04-video-cadeau.mp4` | Chapitre IV — Nos 1 mois (vidéo) |
| 4 | `05-bouquet-fleurs.png` | Chapitre V — Une attention pour toi |
| 5 | `06-sourire-salon.png` | Le Final — Sous les étoiles |

## Variables d'environnement

```env
TELEGRAM_BOT_TOKEN="..."
TELEGRAM_CHAT_ID="..."
```

## Développement local

```bash
npm install
npm run dev
```
