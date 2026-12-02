/**
 * StateMachine.js
 * Gerenciador de estados globais do jogo
 * MENU → AIRPLANE → DROP → PLAYING → GAMEOVER
 */

import { eventBus } from './EventBus.js';

export const GameState = {
  MENU: 'MENU',
  AIRPLANE: 'AIRPLANE',
  DROP: 'DROP',
  PLAYING: 'PLAYING',
  GAMEOVER: 'GAMEOVER'
};

class StateMachine {
  constructor() {
    this.current = GameState.MENU;
    this.previous = null;
    this.data = {};
  }

  get state() {
    return this.current;
  }

  is(state) {
    return this.current === state;
  }

  canTransitionTo(next) {
    const transitions = {
      [GameState.MENU]: [GameState.AIRPLANE],
      [GameState.AIRPLANE]: [GameState.DROP],
      [GameState.DROP]: [GameState.PLAYING],
      [GameState.PLAYING]: [GameState.GAMEOVER],
      [GameState.GAMEOVER]: [GameState.MENU, GameState.AIRPLANE]
    };
    return transitions[this.current]?.includes(next) ?? false;
  }

  set(next, data = {}) {
    if (this.current === next) return false;

    this.previous = this.current;
    this.current = next;
    this.data = data;

    eventBus.emit('STATE_CHANGED', {
      from: this.previous,
      to: this.current,
      data: this.data
    });

    console.log(`[StateMachine] ${this.previous} → ${this.current}`);
    return true;
  }

  reset() {
    this.previous = this.current;
    this.current = GameState.MENU;
    this.data = {};
    eventBus.emit('STATE_CHANGED', {
      from: this.previous,
      to: this.current,
      data: {}
    });
  }
}

export const stateMachine = new StateMachine();
export default stateMachine;
