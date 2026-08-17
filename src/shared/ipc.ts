/** Channel names shared by main, preload and renderer. Keep this the only place they are spelled. */
export const IPC = {
  /** Renderer -> main: the cursor entered (true) or left (false) the goblin's body. */
  setInteractive: 'overlay:set-interactive',
  /** Renderer -> main: move the window by this many device-independent pixels. */
  dragBy: 'overlay:drag-by',
  /** Renderer -> main: user asked to quit from the goblin's context menu. */
  quit: 'app:quit',
} as const;

export interface DragDelta {
  dx: number;
  dy: number;
}
