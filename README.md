# Free Fire Web 3D - Battle Royale

Jogo Battle Royale 3D totalmente procedural feito com Three.js + Vite.

## Como rodar

```bash
npm install
npm run dev
```

Abre em http://localhost:5173

## Status do desenvolvimento

### Parte 1 (atual)
- [x] Estrutura de pastas completa
- [x] package.json + Vite
- [x] index.html + CSS (HUD + Menus)
- [x] GameConfig / WeaponsConfig / ItemsConfig
- [x] Engine (WebGL + Lights + Shadows)
- [x] InputManager (PointerLock + Teclado)
- [x] StateMachine + EventBus + ObjectPool
- [x] main.js com loop e mundo placeholder

### Próximas partes
- [ ] TerrainGenerator (relevo procedural)
- [ ] CharacterMeshBuilder + PlayerController
- [ ] ThirdPersonCamera (ombro direito + colisão)
- [ ] WeaponSystem + balística
- [ ] SafeZoneManager
- [ ] BotAI
- [ ] GlooWallSystem
- [ ] Inventory + Loot
- [ ] Áudio procedural
- [ ] Minimapa

## Controles (quando completo)

| Tecla | Ação |
|-------|------|
| WASD | Mover |
| Mouse | Olhar |
| Shift | Correr |
| C | Agachar |
| Z | Deitar |
| Espaço | Pular / Abrir paraquedas |
| Botão Esquerdo | Atirar |
| Botão Direito | Mirar (ADS) |
| R | Recarregar |
| G | Parede de Gel |
| H | Kit Médico |
| F | Interagir / Pular do avião |
| Tab | Inventário |
