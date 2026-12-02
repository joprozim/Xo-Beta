/**
 * Engine.js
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
    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: !isMobile, powerPreference: 'high-performance', alpha: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = !isMobile;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x9BB5C4, 60, 380);

    this.camera = new THREE.PerspectiveCamera(
      GameConfig.CAMERA_FOV_DEFAULT,
      window.innerWidth / window.innerHeight,
      0.1, 800
    );
    this.camera.position.set(0, 50, 80);

    this._setupLights();
    window.addEventListener('resize', this._onResize.bind(this));
    return this;
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0x87CEEB, 0x556B2F, 0.75);
    this.scene.add(this.hemiLight);

    this.sun = new THREE.DirectionalLight(0xfff4e0, 1.4);
    this.sun.position.set(120, 180, 80);
    this.sun.castShadow = this.renderer.shadowMap.enabled;
    if (this.sun.castShadow) {
      const sc = this.sun.shadow.camera;
      sc.left = sc.bottom = -80; sc.right = sc.top = 80;
      sc.near = 10; sc.far = 400;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.bias = -0.0003;
    }
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.scene.add(new THREE.AmbientLight(0x404860, 0.35));
  }

  updateShadowFocus(targetPosition) {
    if (!this.sun || !this.renderer.shadowMap.enabled) return;
    this.sun.position.copy(targetPosition).add(new THREE.Vector3(60, 100, 40));
    this.sun.target.position.copy(targetPosition);
    this.sun.target.updateMatrixWorld();
  }

  setQuality(level) {
    this.quality = level;
    const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const pr = level === 'high' ? Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2) :
               level === 'medium' ? Math.min(window.devicePixelRatio, 1.25) : 1;
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = level !== 'low' && !isMobile;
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
  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.renderer.dispose();
  }
}

export const engine = new Engine();
export default engine;
