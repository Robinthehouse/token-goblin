import type { GoblinApi } from '../preload/index.js';

declare global {
  interface Window {
    goblin: GoblinApi;
  }
}

export {};
