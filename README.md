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
- Estrutura + Vite + HUD + Menus + Engine + Input + StateMachine

### Parte 2 ✅
- TerrainGenerator, CharacterMeshBuilder, PlayerController, ThirdPersonCamera

### Parte 3 ✅ (atual)
- **WeaponSystem** — tiro com raycast, spread, recoil, recarga, tracers
- Hitmarker (branco / headshot vermelho)
- ADS (botão direito)
- Troca de armas (1 / 2 / 3)
- Loadout inicial: M4A1 + UMP ao iniciar partida
- HUD de armas e munição em tempo real

### Próximas partes
- [ ] AirplaneSystem + Drop real
- [ ] SafeZoneManager (gás)
- [ ] BuildingFactory
- [ ] BotAI
- [ ] GlooWallSystem
- [ ] Inventory + Loot
- [ ] Áudio procedural
- [ ] Minimapa

## Controles atuais

| Tecla / Input | Ação |
|---------------|------|
| WASD | Mover |
| Mouse | Olhar |
| Botão Esquerdo | Atirar |
| Botão Direito | Mirar (ADS) |
| Shift | Correr |
| C | Agachar |
| Z | Deitar |
| Espaço | Pular |
| 1 / 2 / 3 | Trocar arma |
| R | Recarregar |
| Clique na tela | Capturar mouse |

## Estrutura

```
src/
├── config/
├── core/
├── world/          # TerrainGenerator
├── entities/       # Character, Player, Camera
├── combat/         # WeaponSystem ✅
├── audio/
├── ui/
└── main.js
```
