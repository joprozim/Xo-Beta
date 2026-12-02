/**
 * Engine.js - otimizado mobile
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
    this.isMobile = false;
  }

  init(canvas) {
    this.container = canvas.parentElement;
    this.isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !this.isMobile,
      powerPreference: this.isMobile ? 'low-power' : 'high-performance',
      alpha: false
    });
    // Mobile: 1 pixel por CSS pixel (bem mais leve)
    this.renderer.setPixelRatio(this.isMobile ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x9BB5C4, this.isMobile ? 35 : 80, this.isMobile ? 160 : 350);

    this.camera = new THREE.PerspectiveCamera(
      GameConfig.CAMERA_FOV_DEFAULT,
      window.innerWidth / window.innerHeight,
      0.5,
      this.isMobile ? 280 : 700
    );
    this.camera.position.set(0, 50, 80);

    this._setupLights();
    window.addEventListener('resize', this._onResize.bind(this));
    return this;
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x556B2F, 0.85);
    this.scene.add(this.hemiLight);

    this.sun = new THREE.DirectionalLight(0xfff4e0, 1.2);
    this.sun.position.set(80, 120, 60);
    this.sun.castShadow = this.renderer.shadowMap.enabled;
    if (this.sun.castShadow) {
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -60; sc.right = sc.top = 60;
      sc.near = 10; sc.far = 300;
      this.sun.shadow.mapSize.set(512, 512);
      this.sun.shadow.bias = -0.0003;
    }
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.scene.add(new THREE.AmbientLight(0x405070, 0.4));
  }

  updateShadowFocus(targetPosition) {
    if (!this.sun || !this.renderer.shadowMap.enabled) return;
    this.sun.position.copy(targetPosition).add(new THREE.Vector3(50, 80, 30));
    this.sun.target.position.copy(targetPosition);
    this.sun.target.updateMatrixWorld();
  }

  setQuality(level) {
    this.quality = level;
    if (this.isMobile) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const pr = level === 'high' ? Math.min(window.devicePixelRatio, 2) : level === 'medium' ? 1.25 : 1;
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = level !== 'low';
  }

  _onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render() { this.renderer.render(this.scene, this.camera); }
  get delta() { return Math.min(this.clock.getDelta(), 0.05); }
  get elapsed() { return this.clock.elapsedTime; }
}

export const engine = new Engine();
export default engine;
