/**
 * main.js - Free Fire Web 3D (3a pessoa + aviao + loot)
 */
import * as THREE from 'three';
import { engine } from './core/Engine.js';
import { inputManager } from './core/InputManager.js';
import { stateMachine, GameState } from './core/StateMachine.js';
import { eventBus } from './core/EventBus.js';
import { GameConfig } from './config/GameConfig.js';
import { TerrainGenerator } from './world/TerrainGenerator.js';
import { SafeZoneManager } from './world/SafeZoneManager.js';
import { PlayerController } from './entities/PlayerController.js';
import { ThirdPersonCamera } from './entities/ThirdPersonCamera.js';
import { WeaponSystem } from './combat/WeaponSystem.js';
import { spawnBots } from './entities/BotAI.js';
import { mobileControls } from './ui/MobileControls.js';
import { AirplaneSystem } from './world/AirplaneSystem.js';
import { LootSystem } from './world/LootSystem.js';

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
const hitmarkerEl = document.getElementById('hitmarker');
const weapon1El = document.getElementById('weapon-1');
const weapon2El = document.getElementById('weapon-2');
const aliveCountEl = document.querySelector('#alive-count span');
const killCountEl = document.querySelector('#kill-count span');

let terrain, player, cameraCtrl, weapons, zone, airplane, loot;
let nearestLoot = null;
let bots = [];
let isRunning = false, hitmarkerTimer = 0, kills = 0, matchTime = 0, zoneDamageAcc = 0;

function init() {
  engine.init(canvas);
  engine.setQuality(qualitySelect?.value || 'medium');
  inputManager.init(canvas);
  mobileControls.init();

  sensitivitySlider?.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    if (sensValue) sensValue.textContent = val.toFixed(1);
    inputManager.setSensitivity(val);
  });
  qualitySelect?.addEventListener('change', (e) => engine.setQuality(e.target.value));
  startBtn?.addEventListener('click', startMatch);
  playAgainBtn?.addEventListener('click', () => {
    gameoverScreen.classList.add('hidden');
    menuScreen.classList.remove('hidden');
    stateMachine.set(GameState.MENU);
    resetGame();
  });

  eventBus.on('STATE_CHANGED', onStateChanged);
  eventBus.on('PLAYER_STATS_CHANGED', updateHudStats);
  eventBus.on('PLAYER_DIED', onPlayerDied);
  eventBus.on('WEAPON_CHANGED', updateWeaponHud);
  eventBus.on('HITMARKER', showHitmarker);
  eventBus.on('ADS_CHANGED', ({ active, sniper }) => cameraCtrl?.setAds(active, sniper));
  eventBus.on('WEAPON_FIRED', () => cameraCtrl?.addShake(0.04));
  eventBus.on('BOT_KILLED', ({ name }) => {
    kills++;
    if (killCountEl) killCountEl.textContent = String(kills);
    const feed = document.getElementById('kill-feed');
    if (feed) {
      const entry = document.createElement('div');
      entry.className = 'kill-entry';
      entry.textContent = 'Você eliminou ' + name;
      feed.prepend(entry);
      setTimeout(() => entry.remove(), 4000);
    }
  });

  terrain = new TerrainGenerator(engine.scene);
  terrain.generate();
  player = new PlayerController(engine.scene, terrain);
  cameraCtrl = new ThirdPersonCamera(engine.camera, player, terrain);
  weapons = new WeaponSystem(player, engine.scene, engine.camera);
  weapons.setTerrain(terrain.mesh);
  zone = new SafeZoneManager(engine.scene);
  airplane = new AirplaneSystem(engine.scene);
  loot = new LootSystem(engine.scene, terrain);

  const spawnH = terrain.getHeightAt(0, 0);
  player.position.set(0, spawnH + 1, 0);
  player.mesh.position.copy(player.position);
  player.mesh.visible = true;
  engine.camera.position.set(4, spawnH + 3, 7);
  engine.camera.lookAt(0, spawnH + 1.4, 0);

  isRunning = true;
  animate();
}

function resetGame() {
  kills = 0; matchTime = 0;
  if (killCountEl) killCountEl.textContent = '0';
  if (aliveCountEl) aliveCountEl.textContent = '13';
  bots.forEach(b => { if (b.mesh) engine.scene.remove(b.mesh); });
  bots = [];
  loot?.clear();
  if (player) {
    const h = terrain.getHeightAt(0, 0);
    player.position.set(0, h + 1, 0);
    player.velocity.set(0, 0, 0);
    player.hp = GameConfig.PLAYER_MAX_HP;
    player.ep = GameConfig.PLAYER_MAX_EP;
    player.isAlive = true;
    player.isFalling = false;
    player.parachuteOpen = false;
    player.yaw = 0; player.pitch = 0;
    player.mesh.position.copy(player.position);
    player.mesh.visible = true;
    updateHudStats({ hp: player.hp, ep: player.ep });
  }
  weapons?.giveStarterLoadout();
}

function startMatch() {
  menuScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  resetGame();
  weapons?.giveStarterLoadout();
  loot.spawnAroundMap(70);
  bots = spawnBots(engine.scene, terrain, GameConfig.BOT_COUNT);
  weapons.setTargets(bots);

  stateMachine.set(GameState.AIRPLANE);
  airplane.start();
  const dropPos = airplane.getDropPosition();
  player.position.copy(dropPos);
  player.mesh.position.copy(dropPos);
  player.mesh.visible = true;
  cameraCtrl.snap();

  const dropPrompt = document.getElementById('drop-prompt');
  if (dropPrompt) dropPrompt.classList.remove('hidden');

  if (!mobileControls.enabled) inputManager.requestLock();
  updateHudStats({ hp: player.hp, ep: player.ep });
  updateWeaponHud();
}

function onPlayerDied() {
  const alive = 1 + bots.filter(b => b.isAlive).length;
  stateMachine.set(GameState.GAMEOVER, { won: false, position: alive, kills, time: matchTime });
}

function onStateChanged({ to, data }) {
  if (to === GameState.GAMEOVER) {
    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
    inputManager.exitLock();
    const title = document.getElementById('result-title');
    if (data?.won) { title.textContent = 'BOOYAH!'; title.classList.add('win'); }
    else { title.textContent = 'ELIMINADO'; title.classList.remove('win'); }
    const posEl = document.getElementById('final-position');
    const killsEl = document.getElementById('final-kills');
    const timeEl = document.getElementById('final-time');
    if (posEl) posEl.textContent = '#' + (data?.position ?? '?') + ' / 13';
    if (killsEl) killsEl.textContent = String(data?.kills ?? 0);
    if (timeEl) {
      const t = Math.floor(data?.time || 0);
      timeEl.textContent = String(Math.floor(t/60)).padStart(2,'0') + ':' + String(t%60).padStart(2,'0');
    }
  }
}

function updateHudStats({ hp, ep }) {
  if (hp !== undefined && hpBar) {
    hpBar.style.width = (hp / GameConfig.PLAYER_MAX_HP) * 100 + '%';
    if (hpText) hpText.textContent = Math.ceil(hp) + '/' + GameConfig.PLAYER_MAX_HP;
  }
  if (ep !== undefined && epBar) epBar.style.width = (ep / GameConfig.PLAYER_MAX_EP) * 100 + '%';
}

function updateWeaponHud() {
  if (!weapons) return;
  const slot0 = weapons.slots[0], slot1 = weapons.slots[1];
  if (weapon1El) {
    const w0 = slot0.weapon;
    weapon1El.querySelector('.weapon-name').textContent = w0 ? w0.name : '-';
    weapon1El.querySelector('.ammo').textContent = w0 ? (w0.magSize === Infinity ? 'inf' : slot0.ammoInMag + '/' + slot0.reserveAmmo) : '-';
    weapon1El.classList.toggle('active', weapons.activeSlot === 0);
  }
  if (weapon2El) {
    const w1 = slot1.weapon;
    weapon2El.querySelector('.weapon-name').textContent = w1 ? w1.name : '-';
    weapon2El.querySelector('.ammo').textContent = w1 ? (w1.magSize === Infinity ? 'inf' : slot1.ammoInMag + '/' + slot1.reserveAmmo) : '-';
    weapon2El.classList.toggle('active', weapons.activeSlot === 1);
  }
}

function showHitmarker({ headshot }) {
  if (!hitmarkerEl) return;
  hitmarkerEl.classList.remove('hidden');
  hitmarkerEl.classList.toggle('headshot', !!headshot);
  hitmarkerTimer = 0.18;
}

function applyMobileInput() {
  if (!mobileControls.enabled || !player) return;
  const mx = mobileControls.moveX, my = mobileControls.moveY;
  inputManager.keys['KeyW'] = my < -0.25;
  inputManager.keys['KeyS'] = my > 0.25;
  inputManager.keys['KeyA'] = mx < -0.25;
  inputManager.keys['KeyD'] = mx > 0.25;
  inputManager.keys['ShiftLeft'] = mobileControls.sprint || (Math.abs(my) > 0.7 && my < 0);
  inputManager.keys['Space'] = mobileControls.jump;
  inputManager.keys['KeyC'] = mobileControls.crouch;
  inputManager.mouse.left = mobileControls.fire;
  inputManager.mouse.right = mobileControls.aim;
}

let lookTouchId = null, lastLookX = 0, lastLookY = 0;
function setupTouchLook() {
  canvas.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (t.clientX > window.innerWidth * 0.4) {
        lookTouchId = t.identifier; lastLookX = t.clientX; lastLookY = t.clientY; break;
      }
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId && player) {
        const dx = t.clientX - lastLookX, dy = t.clientY - lastLookY;
        lastLookX = t.clientX; lastLookY = t.clientY;
        player.yaw -= dx * 0.005 * inputManager.sensitivity;
        player.pitch -= dy * 0.005 * inputManager.sensitivity;
        player.pitch = Math.max(-1.25, Math.min(1.25, player.pitch));
        break;
      }
    }
  }, { passive: true });
  canvas.addEventListener('touchend', (e) => {
    for (const t of e.changedTouches) if (t.identifier === lookTouchId) lookTouchId = null;
  });
}

function animate() {
  if (!isRunning) return;
  requestAnimationFrame(animate);
  const delta = engine.delta;

  if (stateMachine.is(GameState.AIRPLANE)) {
    applyMobileInput();
    const wantDrop = inputManager.keys['Space'] || inputManager.keys['KeyF'] || mobileControls.jump;
    const didDrop = airplane.update(delta, wantDrop);
    player.position.copy(airplane.getDropPosition());
    player.yaw = airplane.getYaw();
    player.mesh.position.copy(player.position);
    player.mesh.rotation.y = player.yaw;
    player.mesh.visible = true;
    engine.camera.position.set(
      player.position.x + Math.sin(player.yaw) * 10,
      player.position.y + 5,
      player.position.z + Math.cos(player.yaw) * 10
    );
    engine.camera.lookAt(player.position.x, player.position.y, player.position.z);
    if (didDrop) {
      const dropPrompt = document.getElementById('drop-prompt');
      if (dropPrompt) dropPrompt.classList.add('hidden');
      player.startFreefall(airplane.getDropPosition(), airplane.getYaw());
      stateMachine.set(GameState.DROP);
    }
  }

  if (stateMachine.is(GameState.DROP)) {
    applyMobileInput();
    player.update(delta);
    player.mesh.visible = true;
    cameraCtrl.update(delta);
    if (!player.isFalling) {
      stateMachine.set(GameState.PLAYING);
      zone.start();
    }
  }

  if (stateMachine.is(GameState.PLAYING)) {
    matchTime += delta;
    applyMobileInput();
    if (player?.isAlive) {
      player.update(delta);
      player.mesh.visible = true;
      weapons?.update(delta);
      nearestLoot = loot.update(delta, player.position);
      const wantPick = inputManager.keys['KeyE'] || inputManager.keys['KeyF'] || mobileControls.jump;
      if (nearestLoot && (wantPick || player.position.distanceTo(nearestLoot.mesh.position) < 1.6)) {
        loot.tryPickup(nearestLoot, weapons, player);
        nearestLoot = null;
        updateWeaponHud();
      }
      const zoneInfo = zone.update(delta, player.position);
      if (!zoneInfo.inZone && zoneInfo.damage > 0) {
        zoneDamageAcc += zoneInfo.damage * delta;
        if (zoneDamageAcc >= 1) {
          const dmg = Math.floor(zoneDamageAcc);
          zoneDamageAcc -= dmg;
          player.takeDamage(dmg);
        }
      }
      let aliveBots = 0;
      for (const bot of bots) {
        if (bot.isAlive) {
          aliveBots++;
          const botDist = Math.sqrt((bot.position.x - zoneInfo.center.x)**2 + (bot.position.z - zoneInfo.center.z)**2);
          bot.update(delta, player, { center: zoneInfo.center, radius: zoneInfo.radius, inZone: botDist <= zoneInfo.radius, damage: zoneInfo.damage });
        }
      }
      if (aliveCountEl) aliveCountEl.textContent = String(1 + aliveBots);
      if (aliveBots === 0 && player.isAlive) {
        stateMachine.set(GameState.GAMEOVER, { won: true, position: 1, kills, time: matchTime });
      }
      cameraCtrl.update(delta);
      engine.updateShadowFocus(player.position);
    }
  }

  if (hitmarkerTimer > 0) {
    hitmarkerTimer -= delta;
    if (hitmarkerTimer <= 0) hitmarkerEl?.classList.add('hidden');
  }

  if (stateMachine.is(GameState.MENU) && player) {
    const t = engine.elapsed * 0.25;
    const h = terrain.getHeightAt(0, 0);
    engine.camera.position.set(Math.cos(t) * 8, h + 3.2, Math.sin(t) * 8);
    engine.camera.lookAt(0, h + 1.3, 0);
    player.mesh.visible = true;
  }

  engine.render();
  inputManager.endFrame();
}

init();
setupTouchLook();
