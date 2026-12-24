# 🎄 ACM · Slop & Drop — Cozy Home 3D Christmas Tree

A full-stack interactive 3D holiday showcase (**React + Vite + Three.js + GSAP + Express backend**) created for **ACM's Slop & Drop** AI game jam.

---

## ✨ Experience Flow
1. **Cinematic Opening (`IntroSequence.jsx`)**: Pitch-black screen → glowing official **ACM diamond logo** → brushed-gold **SLOP & DROP** title reveal → **first-person 3D walk-in** into a warm brown timber living room.
2. **Cozy Brown Home Interior (`LivingRoomScene.js` & `textures.js`)**:
   - Dark walnut hardwood floorboards, warm cedar timber walls, exposed ceiling beams, heirloom crimson-gold hearth rug, and wrapped gifts around the tree skirt.
   - **Crackling Stone/Brick Fireplace** on the left with custom GLSL volumetric flames, rising glowing embers, flickering firelight shadows, stockings, and brass candlesticks.
   - **Frosted Mullioned Window** on the back-right looking out onto drifting midnight snow with cool moonlight contrast.
   - **Hyper-Realistic Indoor Christmas Tree**: 3,600+ instanced dark-spruce pine bough sprays, 420 warm-white micro fairy lights, **15 PBR blown-glass/crystal/brass ornaments** spiraling bottom-to-top, golden firefly path, and sculpted 3D Big Star.
3. **15 Embedded Playable Games (`GameModal.jsx`)**: Click any ornament to fly the camera up to it, view creator info & live server play count, and play inside the embedded stage (with Fullscreen, Restart, and Open in New Tab).
4. **Restructured Big Star Finale (`StarFinaleModal.jsx` & `SantaArt.jsx`)**:
   - **Left column**: Cozy fireside **Santa Claus** portrait, Star Power progress, Christmas Music Box, and celebration sparkles / window fireworks.
   - **Right column**: Merry Christmas message, Santa's Dev Fortune, **Live Backend-Synced Community Wish Wall**, and the **15-Creator Hall of Fame**.

---

## 🗄️ Backend Storage (How Wishes & Play Counts Work)
The Express server ([server/index.js](./server/index.js)) persists data directly to disk in `./data/` (atomic writes):
- **`GET /api/config`** → serves `./data/games.json` (15 participant games + event & Big Star text)
- **`GET /api/wishes` & `POST /api/wishes`** → reads/writes visitor names, Christmas wishes, and timestamps to `./data/wishes.json` (shared live across ALL visitors!)
- **`GET /api/stats` & `POST /api/plays/:gameId`** → tracks real global play counts per game in `./data/stats.json`

*(Note: When deploying to a serverless host like Vercel/Render/Railway later, you can keep running `server/index.js` on a persistent Node host like Railway/Render/Fly.io/VPS, or swap the 2 tiny `readJson`/`writeJsonAtomic` helpers in `server/index.js` to Supabase/Postgres/Upstash Redis in ~15 lines!)*

---

## 🎮 Swapping In Your 15 Real Games
Open **`data/games.json`** and replace the 15 placeholder items in `"games"`:
- **External URLs**: `"url": "https://your-game.vercel.app"`
- **Local HTML games**: Drop folders inside `./public/games/<game-folder>/index.html` and set `"url": "/games/<game-folder>/index.html"`

---

## 🚀 Running Locally
```powershell
npm install
npm run build
npm start
```
Open **`http://127.0.0.1:4173`**!
