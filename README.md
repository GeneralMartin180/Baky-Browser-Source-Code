# Baky Browser Source Code

Baky Browser je desktopový prehliadač postavený na `Electron + React + Vite`.

Obsahuje najmä:
- vlastné rozhranie browsera
- Baky Cloud režim
- anti-tracking / adblock vrstvu
- bezpečnostné úrovne `Standard`, `Safer`, `Safest`
- Windows build flow pre setup `.exe`

## Lokálne spustenie

Požiadavky:
- Node.js
- npm

Postup:
1. `npm install`
2. skopíruj [.env.example](.env.example) do `.env.local`
3. doplň vlastný `GEMINI_API_KEY`, ak chceš používať AI funkcie
4. `npm run dev`
5. v druhom termináli spusti Electron shell podľa potreby

## Build

- produkčný frontend build: `npm run build`
- Windows setup build: `npm run dist`

## Poznámky

- Tento repo je source code repo. Build výstupy, `node_modules`, lokálne Tor bundle súbory a tajné kľúče sa sem necommitujú.
- `.env.local` sa nesmie pushovať na GitHub.
