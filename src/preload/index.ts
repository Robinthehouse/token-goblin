import { contextBridge, ipcRenderer } from 'electron';
import { IPC, type DragDelta } from '../shared/ipc.js';

const api = {
  /** Toggle whether clicks land on the goblin or fall through to the window behind. */
  setInteractive(interactive: boolean): void {
    ipcRenderer.send(IPC.setInteractive, interactive);
  },
  /** Move the overlay window by a delta in device-independent pixels. */
  dragBy(delta: DragDelta): void {
    ipcRenderer.send(IPC.dragBy, delta);
  },
  quit(): void {
    ipcRenderer.send(IPC.quit);
  },
};

export type GoblinApi = typeof api;

contextBridge.exposeInMainWorld('goblin', api);
