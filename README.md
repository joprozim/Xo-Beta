# Free Fire Web 3D - Battle Royale

Jogo Battle Royale 3D totalmente procedural feito com Three.js + Vite.

## Como rodar

```bash
git clone https://github.com/joprozim/Xo-Beta.git
cd Xo-Beta
npm install
npm run dev
```

Abre em http://localhost:5173

## Status do desenvolvimento

### Parte 1 ✅
- Estrutura de pastas + Vite + package.json
- index.html + CSS (HUD + Menus)
- GameConfig / WeaponsConfig / ItemsConfig
- Engine, InputManager, StateMachine, EventBus, ObjectPool

### Parte 2 ✅ (atual)
- **TerrainGenerator** — relevo procedural multi-oitava, praias, platôs, `getHeightAt`
- **CharacterMeshBuilder** — boneco articulado completo + slots de equipamento
- **PlayerController** — WASD, sprint, agachar (C), deitar (Z), pular, regeneração EP→HP, suporte a paraquedas
- **ThirdPersonCamera** — ombro direito, spring arm, ADS, shake, ajuste por postura
- main.js totalmente integrado

### Próximas partes
- [ ] AirplaneSystem + Drop (queda livre real)
- [ ] WeaponSystem + balística + hitmarkers
- [ ] SafeZoneManager (gás)
- [ ] BuildingFactory (casas entráveis)
- [ ] BotAI
- [ ] GlooWallSystem
- [ ] Inventory + Loot
- [ ] Áudio procedural
- [ ] Minimapa

## Controles atuais

| Tecla | Ação |
|-------|------|
| WASD | Mover |
| Mouse | Olhar (com pointer lock) |
| Shift | Correr |
| C | Agachar |
| Z | Deitar |
| Espaço | Pular |
| Clique esquerdo no jogo | Capturar mouse |

## Estrutura

```
src/
├── config/         # GameConfig, Weapons, Items
├── core/           # Engine, Input, StateMachine, EventBus, ObjectPool
├── world/          # TerrainGenerator
├── entities/       # CharacterMeshBuilder, PlayerController, ThirdPersonCamera
├── combat/         # (próximo)
├── audio/          # (próximo)
├── ui/             # (próximo)
└── main.js
```
