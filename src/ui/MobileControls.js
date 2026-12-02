/**
 * MobileControls.js
 * Botões e joystick virtual para celular / touch
 */

import { eventBus } from '../core/EventBus.js';

export class MobileControls {
  constructor() {
    this.enabled = false;
    this.container = null;
    this.joy = { active: false, originX: 0, originY: 0, dx: 0, dy: 0, maxRadius: 50 };
    this.buttons = { fire: false, aim: false, jump: false, crouch: false, reload: false, sprint: false };
    this._onResize = this._checkMobile.bind(this);
  }

  init() {
    this._createDOM();
    this._checkMobile();
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);
  }

  _checkMobile() {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmall = window.innerWidth < 900;
    this.enabled = isTouch || isSmall;
    if (this.container) this.container.style.display = this.enabled ? 'block' : 'none';
    eventBus.emit('MOBILE_CONTROLS', this.enabled);
  }

  _createDOM() {
    const el = document.createElement('div');
    el.id = 'mobile-controls';
    el.innerHTML = `
      <div id="joy-zone">
        <div id="joy-base"><div id="joy-stick"></div></div>
      </div>
      <div id="btn-zone">
        <button class="m-btn" id="m-aim" data-btn="aim">MIRAR</button>
        <button class="m-btn fire" id="m-fire" data-btn="fire">TIRO</button>
        <button class="m-btn" id="m-jump" data-btn="jump">PULAR</button>
        <button class="m-btn" id="m-crouch" data-btn="crouch">AGACHAR</button>
        <button class="m-btn small" id="m-reload" data-btn="reload">R</button>
        <button class="m-btn small" id="m-sprint" data-btn="sprint">CORRER</button>
      </div>
    `;
    document.getElementById('game-container').appendChild(el);
    this.container = el;
    this._bindJoystick();
    this._bindButtons();
    this._injectStyles();
  }

  _injectStyles() {
    if (document.getElementById('mobile-controls-css')) return;
    const style = document.createElement('style');
    style.id = 'mobile-controls-css';
    style.textContent = `
      #mobile-controls { position:absolute; inset:0; pointer-events:none; z-index:40; display:none; }
      #joy-zone { position:absolute; left:0; bottom:0; width:45%; height:45%; pointer-events:auto; touch-action:none; }
      #joy-base {
        position:absolute; left:28px; bottom:28px; width:110px; height:110px; border-radius:50%;
        background:rgba(255,255,255,0.12); border:2px solid rgba(255,255,255,0.25);
        display:flex; align-items:center; justify-content:center;
      }
      #joy-stick {
        width:48px; height:48px; border-radius:50%; background:rgba(255,255,255,0.45);
        border:2px solid rgba(255,255,255,0.6); transform:translate(0,0);
      }
      #joy-stick.active { background:rgba(255,152,0,0.7); }
      #btn-zone {
        position:absolute; right:12px; bottom:20px; display:flex; flex-wrap:wrap; gap:10px;
        width:170px; justify-content:flex-end; pointer-events:auto; touch-action:none;
      }
      .m-btn {
        width:64px; height:64px; border-radius:50%; border:2px solid rgba(255,255,255,0.35);
        background:rgba(0,0,0,0.45); color:#fff; font-size:11px; font-weight:700;
        pointer-events:auto; user-select:none; display:flex; align-items:center; justify-content:center;
        text-align:center; line-height:1.1; padding:4px;
      }
      .m-btn.fire { width:76px; height:76px; background:rgba(255,60,40,0.55); border-color:rgba(255,100,80,0.7); font-size:13px; }
      .m-btn.small { width:48px; height:48px; font-size:12px; }
      .m-btn:active, .m-btn.pressed { background:rgba(255,152,0,0.65); transform:scale(0.94); }
      .m-btn.fire:active, .m-btn.fire.pressed { background:rgba(255,40,20,0.8); }
      @media (min-width:900px) { #mobile-controls { display:none !important; } }
    `;
    document.head.appendChild(style);
  }

  _bindJoystick() {
    const zone = document.getElementById('joy-zone');
    const stick = document.getElementById('joy-stick');
    const base = document.getElementById('joy-base');

    const start = (x, y) => {
      this.joy.active = true;
      const rect = base.getBoundingClientRect();
      this.joy.originX = rect.left + rect.width / 2;
      this.joy.originY = rect.top + rect.height / 2;
      stick.classList.add('active');
      move(x, y);
    };
    const move = (x, y) => {
      if (!this.joy.active) return;
      let dx = x - this.joy.originX;
      let dy = y - this.joy.originY;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > this.joy.maxRadius) {
        dx = (dx / len) * this.joy.maxRadius;
        dy = (dy / len) * this.joy.maxRadius;
      }
      this.joy.dx = dx / this.joy.maxRadius;
      this.joy.dy = dy / this.joy.maxRadius;
      stick.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    };
    const end = () => {
      this.joy.active = false;
      this.joy.dx = 0; this.joy.dy = 0;
      stick.style.transform = 'translate(0,0)';
      stick.classList.remove('active');
    };

    zone.addEventListener('touchstart', (e) => { e.preventDefault(); const t = e.changedTouches[0]; start(t.clientX, t.clientY); }, { passive: false });
    zone.addEventListener('touchmove', (e) => { e.preventDefault(); const t = e.changedTouches[0]; move(t.clientX, t.clientY); }, { passive: false });
    zone.addEventListener('touchend', (e) => { e.preventDefault(); end(); }, { passive: false });
    zone.addEventListener('touchcancel', end);
  }

  _bindButtons() {
    const map = { 'm-fire': 'fire', 'm-aim': 'aim', 'm-jump': 'jump', 'm-crouch': 'crouch', 'm-reload': 'reload', 'm-sprint': 'sprint' };
    Object.entries(map).forEach(([id, key]) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const down = (e) => {
        e.preventDefault();
        this.buttons[key] = true;
        btn.classList.add('pressed');
        if (key === 'reload') eventBus.emit('KEY_DOWN', 'KeyR');
      };
      const up = (e) => { e.preventDefault(); this.buttons[key] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('touchstart', down, { passive: false });
      btn.addEventListener('touchend', up, { passive: false });
      btn.addEventListener('touchcancel', up);
      btn.addEventListener('mousedown', down);
      btn.addEventListener('mouseup', up);
      btn.addEventListener('mouseleave', up);
    });
  }

  get moveX() { return this.enabled ? this.joy.dx : 0; }
  get moveY() { return this.enabled ? this.joy.dy : 0; }
  get fire() { return this.buttons.fire; }
  get aim() { return this.buttons.aim; }
  get jump() { return this.buttons.jump; }
  get crouch() { return this.buttons.crouch; }
  get sprint() { return this.buttons.sprint; }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    if (this.container) this.container.remove();
  }
}

export const mobileControls = new MobileControls();
export default mobileControls;
