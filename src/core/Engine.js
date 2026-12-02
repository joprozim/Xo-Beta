/**
 * Engine.js
 * Setup do WebGLRenderer, Scene, Lights, Shadows, Resize e Post-processing básico
 */

import * as THREE from 'three';
import { GameConfig } from '../config/GameConfig.js';

class Engine {
  constructor() {
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.clock = new THREE.Clock();
    this.sun = null;
    this.hemiLight = null;
    this.container = null;
    this.quality = 'medium';
  }

  init(canvas) {
    this.container = canvas.parentElement;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(GameConfig.COLORS.SKY);
    this.scene.fog = new THREE.FogExp2(GameConfig.COLORS.FOG, 0.0028);

    this.camera = new THREE.PerspectiveCamera(
      GameConfig.CAMERA_FOV_DEFAULT,
      window.innerWidth / window.innerHeight,
      0.1,
      1200
    );
    this.camera.position.set(0, 50, 80);

    this._setupLights();

    window.addEventListener('resize', this._onResize.bind(this));

    return this;
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(
      GameConfig.COLORS.SKY,
      GameConfig.COLORS.GROUND,
      0.65
    );
    this.scene.add(this.hemiLight);

    this.sun = new THREE.DirectionalLight(0xfff4e0, 1.35);
    this.sun.position.set(120, 180, 80);
    this.sun.castShadow = true;

    const shadowCam = this.sun.shadow.camera;
    const extent = 80;
    shadowCam.left = -extent;
    shadowCam.right = extent;
    shadowCam.top = extent;
    shadowCam.bottom = -extent;
    shadowCam.near = 10;
    shadowCam.far = 400;
    this.sun.shadow.mapSize.set(
      GameConfig.SHADOW_MAP_SIZE,
      GameConfig.SHADOW_MAP_SIZE
    );
    this.sun.shadow.bias = -0.0003;
    this.sun.shadow.normalBias = 0.02;

    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    const ambient = new THREE.AmbientLight(0x404860, 0.25);
    this.scene.add(ambient);
  }

  updateShadowFocus(targetPosition) {
    if (!this.sun) return;
    const offset = new THREE.Vector3(60, 100, 40);
    this.sun.position.copy(targetPosition).add(offset);
    this.sun.target.position.copy(targetPosition);
    this.sun.target.updateMatrixWorld();
  }

  setQuality(level) {
    this.quality = level;
    const pr = level === 'high' ? Math.min(window.devicePixelRatio, 2) :
               level === 'medium' ? Math.min(window.devicePixelRatio, 1.5) : 1;
    this.renderer.setPixelRatio(pr);

    const shadowSize = level === 'high' ? 2048 : level === 'medium' ? 1024 : 512;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;

    this.renderer.shadowMap.enabled = level !== 'low';
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  get delta() {
    return Math.min(this.clock.getDelta(), 0.05);
  }

  get elapsed() {
    return this.clock.elapsedTime;
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}

export const engine = new Engine();
export default engine;
