/**
 * InputManager.js
 * Gerenciamento de Teclado, Mouse, PointerLock API e Buffer de Inputs
 */

import { eventBus } from './EventBus.js';

class InputManager {
  constructor() {
    this.keys = {};
    this.mouse = {
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      left: false,
      right: false,
      middle: false
    };
    this.sensitivity = 1.0;
    this.pointerLocked = false;
    this.enabled = true;

    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundMouseMove = this._onMouseMove.bind(this);
    this._boundMouseDown = this._onMouseDown.bind(this);
    this._boundMouseUp = this._onMouseUp.bind(this);
    this._boundPointerLockChange = this._onPointerLockChange.bind(this);
    this._boundContextMenu = (e) => e.preventDefault();
  }

  init(canvas) {
    this.canvas = canvas;

    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    document.addEventListener('mousemove', this._boundMouseMove);
    document.addEventListener('mousedown', this._boundMouseDown);
    document.addEventListener('mouseup', this._boundMouseUp);
    document.addEventListener('pointerlockchange', this._boundPointerLockChange);
    document.addEventListener('contextmenu', this._boundContextMenu);

    canvas.addEventListener('click', () => {
      if (!this.pointerLocked && this.enabled) {
        canvas.requestPointerLock();
      }
    });
  }

  dispose() {
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    document.removeEventListener('mousemove', this._boundMouseMove);
    document.removeEventListener('mousedown', this._boundMouseDown);
    document.removeEventListener('mouseup', this._boundMouseUp);
    document.removeEventListener('pointerlockchange', this._boundPointerLockChange);
    document.removeEventListener('contextmenu', this._boundContextMenu);
  }

  _onKeyDown(e) {
    if (!this.enabled) return;
    const key = e.code;
    if (!this.keys[key]) {
      this.keys[key] = true;
      eventBus.emit('KEY_DOWN', key);
    }
  }

  _onKeyUp(e) {
    const key = e.code;
    this.keys[key] = false;
    eventBus.emit('KEY_UP', key);
  }

  _onMouseMove(e) {
    if (!this.pointerLocked || !this.enabled) return;
    this.mouse.dx += e.movementX * this.sensitivity;
    this.mouse.dy += e.movementY * this.sensitivity;
  }

  _onMouseDown(e) {
    if (!this.enabled) return;
    if (e.button === 0) this.mouse.left = true;
    if (e.button === 2) this.mouse.right = true;
    if (e.button === 1) this.mouse.middle = true;
    eventBus.emit('MOUSE_DOWN', e.button);
  }

  _onMouseUp(e) {
    if (e.button === 0) this.mouse.left = false;
    if (e.button === 2) this.mouse.right = false;
    if (e.button === 1) this.mouse.middle = false;
    eventBus.emit('MOUSE_UP', e.button);
  }

  _onPointerLockChange() {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    eventBus.emit('POINTER_LOCK', this.pointerLocked);
  }

  endFrame() {
    this.mouse.dx = 0;
    this.mouse.dy = 0;
  }

  isDown(code) {
    return !!this.keys[code];
  }

  get forward() { return this.isDown('KeyW') || this.isDown('ArrowUp'); }
  get backward() { return this.isDown('KeyS') || this.isDown('ArrowDown'); }
  get left() { return this.isDown('KeyA') || this.isDown('ArrowLeft'); }
  get right() { return this.isDown('KeyD') || this.isDown('ArrowRight'); }
  get jump() { return this.isDown('Space'); }
  get sprint() { return this.isDown('ShiftLeft') || this.isDown('ShiftRight'); }
  get crouch() { return this.isDown('KeyC'); }
  get prone() { return this.isDown('KeyZ'); }
  get interact() { return this.isDown('KeyF'); }
  get reload() { return this.isDown('KeyR'); }
  get gloo() { return this.isDown('KeyG'); }
  get medkit() { return this.isDown('KeyH'); }

  setSensitivity(value) {
    this.sensitivity = Math.max(0.1, Math.min(3.0, value));
  }

  requestLock() {
    if (this.canvas && !this.pointerLocked) {
      this.canvas.requestPointerLock();
    }
  }

  exitLock() {
    if (this.pointerLocked) {
      document.exitPointerLock();
    }
  }
}

export const inputManager = new InputManager();
export default inputManager;
