/**
 * main.js
 * Ponto de entrada, inicialização e loop principal
 * Free Fire Web 3D - Battle Royale
 * Parte 2: Terrain + Player + Camera integrados
 */

import * as THREE from 'three';
import { engine } from './core/Engine.js';
import { inputManager } from './core/InputManager.js';
import { stateMachine, GameState } from './core/StateMachine.js';
import { eventBus } from './core/EventBus.js';
import { GameConfig } from './config/GameConfig.js';
import { TerrainGenerator } from './world/TerrainGenerator.js';
import { PlayerController } from './entities/PlayerController.js';
import { ThirdPersonCamera } from './entities/ThirdPersonCamera.js';

const canvas = document.getElementById('game-canvas');
const menuScreen = document.getElementById('menu-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const hud = document.getElementById('hud');
const startBtn = document.getElementById('start-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const sensitivitySlider = document.getElementById('sensitivity');
const sensValue = document.getElementById('sens-value');
const qualitySelect = document.getElementById('quality');
const hpBar = document.getElementById('hp-bar');
const epBar = document.getElementById('ep-bar');
const hpText = document.getElementById('hp-text');

let terrain = null;
let player = null;
let cameraCtrl = null;
let isRunning = false;

function init() {
  engine.init(canvas);
  engine.setQuality(qualitySelect.value);
  inputManager.init(canvas);

  sensitivitySlider.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    sensValue.textContent = val.toFixed(1);
    inputManager.setSensitivity(val);
  });

  qualitySelect.addEventListener('change', (e) => {
    engine.setQuality(e.target.value);
  });

  startBtn.addEventListener('click', startMatch);
  playAgainBtn.addEventListener('click', () => {
    gameoverScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    stateMachine.set(GameState.MENU);
    resetGame();
  });

  eventBus.on('STATE_CHANGED', onStateChanged);
  eventBus.on('PLAYER_STATS_CHANGED', updateHudStats);
  eventBus.on('PLAYER_DIED', () => {
    stateMachine.set(GameState.GAMEOVER, { won: false });
  });

  terrain = new TerrainGenerator(engine.scene);
  terrain.generate();

  player = new PlayerController(engine.scene, terrain);

  cameraCtrl = new ThirdPersonCamera(engine.camera, player, terrain);
  cameraCtrl.setCollisionMeshes([terrain.mesh]);

  const spawnH = terrain.getHeightAt(0, 0);
  player.position.set(0, spawnH + 1, 0);
  player.mesh.position.copy(player.position);

  engine.camera.position.set(4, spawnH + 3, 7);
  engine.camera.lookAt(player.position.x, spawnH + 1.4, player.position.z);

  isRunning = true;
  animate();

  console.log('%c[Free Fire Web 3D] Parte 2 carregada!', 'color: #ff9800; font-weight: bold;');
  console.log('Terrain + PlayerController + ThirdPersonCamera ativos.');
}

function resetGame() {
  if (player) {
    const h = terrain.getHeightAt(0, 0);
    player.position.set(0, h + 1, 0);
    player.velocity.set(0, 0, 0);
    player.hp = GameConfig.PLAYER_MAX_HP;
    player.ep = GameConfig.PLAYER_MAX_EP;
    player.isAlive = true;
    player.isFalling = false;
    player.parachuteOpen = false;
    player.yaw = 0;
    player.pitch = 0;
    player.mesh.position.copy(player.position);
    updateHudStats({ hp: player.hp, ep: player.ep });
  }
}

function startMatch() {
  menuScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  stateMachine.set(GameState.AIRPLANE);

  setTimeout(() => {
    stateMachine.set(GameState.PLAYING);
    inputManager.requestLock();
    updateHudStats({ hp: player.hp, ep: player.ep });
  }, 400);
}

function onStateChanged({ to, data }) {
  if (to === GameState.GAMEOVER) {
    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
    inputManager.exitLock();

    const title = document.getElementById('result-title');
    if (data?.won) {
      title.textContent = 'BOOYAH!';
      title.classList.add('win');
    } else {
      title.textContent = 'ELIMINADO';
      title.classList.remove('win');
    }
  }
}

function updateHudStats({ hp, ep }) {
  if (hp !== undefined) {
    const pct = (hp / GameConfig.PLAYER_MAX_HP) * 100;
    hpBar.style.width = pct + '%';
    hpText.textContent = `${Math.ceil(hp)}/${GameConfig.PLAYER_MAX_HP}`;
  }
  if (ep !== undefined) {
    const pct = (ep / GameConfig.PLAYER_MAX_EP) * 100;
    epBar.style.width = pct + '%';
  }
}

function animate() {
  if (!isRunning) return;
  requestAnimationFrame(animate);

  const delta = engine.delta;

  if (stateMachine.is(GameState.PLAYING) || stateMachine.is(GameState.DROP) || stateMachine.is(GameState.AIRPLANE)) {
    if (player && player.isAlive) {
      player.update(delta);
      cameraCtrl.update(delta);
      engine.updateShadowFocus(player.position);
    }
  }

  if (stateMachine.is(GameState.MENU) && player) {
    const t = engine.elapsed * 0.25;
    const h = terrain.getHeightAt(0, 0);
    engine.camera.position.set(
      Math.cos(t) * 6,
      h + 2.8,
      Math.sin(t) * 6
    );
    engine.camera.lookAt(0, h + 1.3, 0);
  }

  engine.render();
  inputManager.endFrame();
}

init();
