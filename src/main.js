/**
 * main.js
 * Ponto de entrada, inicialização e loop principal
 * Free Fire Web 3D - Battle Royale
 */

import * as THREE from 'three';
import { engine } from './core/Engine.js';
import { inputManager } from './core/InputManager.js';
import { stateMachine, GameState } from './core/StateMachine.js';
import { eventBus } from './core/EventBus.js';
import { GameConfig } from './config/GameConfig.js';

const canvas = document.getElementById('game-canvas');
const menuScreen = document.getElementById('menu-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const hud = document.getElementById('hud');
const startBtn = document.getElementById('start-btn');
const playAgainBtn = document.getElementById('play-again-btn');
const sensitivitySlider = document.getElementById('sensitivity');
const sensValue = document.getElementById('sens-value');
const qualitySelect = document.getElementById('quality');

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
  });

  eventBus.on('STATE_CHANGED', onStateChanged);

  createPlaceholderWorld();

  isRunning = true;
  animate();

  console.log('%c[Free Fire Web 3D] Inicializado com sucesso!', 'color: #ff9800; font-weight: bold;');
  console.log('Estrutura base pronta. Próximos módulos: Terrain, Player, Camera, Weapons...');
}

function createPlaceholderWorld() {
  const groundGeo = new THREE.PlaneGeometry(GameConfig.MAP_SIZE, GameConfig.MAP_SIZE, 64, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x4a7c3f,
    roughness: 0.9,
    metalness: 0.05
  });

  const pos = groundGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getY(i);
    const h = Math.sin(x * 0.02) * Math.cos(z * 0.02) * 4 +
              Math.sin(x * 0.05) * 2;
    pos.setZ(i, h);
  }
  groundGeo.computeVertexNormals();

  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  engine.scene.add(ground);

  const grid = new THREE.GridHelper(GameConfig.MAP_SIZE, 60, 0x335533, 0x224422);
  grid.position.y = 0.1;
  engine.scene.add(grid);

  const body = new THREE.Group();
  const torsoMat = new THREE.MeshStandardMaterial({ color: 0x3366aa, roughness: 0.7, metalness: 0.1 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe0b090, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.25), torsoMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  body.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), skinMat);
  head.position.y = 1.7;
  head.castShadow = true;
  body.add(head);

  const armGeo = new THREE.BoxGeometry(0.12, 0.55, 0.12);
  const leftArm = new THREE.Mesh(armGeo, torsoMat);
  leftArm.position.set(-0.32, 1.15, 0);
  leftArm.castShadow = true;
  body.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, torsoMat);
  rightArm.position.set(0.32, 1.15, 0);
  rightArm.castShadow = true;
  body.add(rightArm);

  const legGeo = new THREE.BoxGeometry(0.16, 0.7, 0.16);
  const leftLeg = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x222233 }));
  leftLeg.position.set(-0.12, 0.4, 0);
  leftLeg.castShadow = true;
  body.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x222233 }));
  rightLeg.position.set(0.12, 0.4, 0);
  rightLeg.castShadow = true;
  body.add(rightLeg);

  body.position.set(0, 0, 0);
  engine.scene.add(body);

  engine.camera.position.set(3, 2.5, 5);
  engine.camera.lookAt(0, 1.2, 0);

  for (let i = 0; i < 12; i++) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.4, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x8b6914, roughness: 0.6 })
    );
    const angle = (i / 12) * Math.PI * 2;
    const dist = 8 + Math.random() * 15;
    box.position.set(Math.cos(angle) * dist, 0.2, Math.sin(angle) * dist);
    box.castShadow = true;
    box.receiveShadow = true;
    engine.scene.add(box);
  }
}

function startMatch() {
  menuScreen.classList.add('hidden');
  hud.classList.remove('hidden');
  stateMachine.set(GameState.AIRPLANE);

  setTimeout(() => {
    stateMachine.set(GameState.PLAYING);
    inputManager.requestLock();
  }, 500);
}

function onStateChanged({ from, to, data }) {
  if (to === GameState.GAMEOVER) {
    hud.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
    inputManager.exitLock();

    const title = document.getElementById('result-title');
    if (data.won) {
      title.textContent = 'BOOYAH!';
      title.classList.add('win');
    } else {
      title.textContent = 'ELIMINADO';
      title.classList.remove('win');
    }
  }
}

function animate() {
  if (!isRunning) return;
  requestAnimationFrame(animate);

  const delta = engine.delta;

  if (stateMachine.is(GameState.PLAYING) || stateMachine.is(GameState.DROP)) {
    if (inputManager.pointerLocked) {
      engine.camera.rotation.y -= inputManager.mouse.dx * 0.002;
      engine.camera.rotation.x -= inputManager.mouse.dy * 0.002;
      engine.camera.rotation.x = Math.max(-1.2, Math.min(1.2, engine.camera.rotation.x));
    }
  }

  engine.render();
  inputManager.endFrame();
}

init();
