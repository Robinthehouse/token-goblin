import { app, ipcMain, BrowserWindow, Menu, Tray, nativeImage } from 'electron';
import { join } from 'node:path';
import { IPC, type DragDelta } from '../shared/ipc.js';
import { clampToWorkArea, createOverlayWindow, hideFromDock } from './overlayWindow.js';
import { attachDiagnostics } from './diagnostics.js';

let overlay: BrowserWindow | null = null;
// Held so the tray is not garbage-collected, which would make the icon vanish.
let tray: Tray | null = null;

// A second instance would spawn a second goblin fighting over the same corner.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  void app.whenReady().then(start);
}

function start(): void {
  hideFromDock();
  overlay = createOverlayWindow();
  attachDiagnostics(overlay);
  loadRenderer(overlay);
  registerIpc();
  createTray();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      overlay = createOverlayWindow();
      attachDiagnostics(overlay);
      loadRenderer(overlay);
    }
  });
}

function loadRenderer(win: BrowserWindow): void {
  const devServer = process.env['ELECTRON_RENDERER_URL'];
  if (devServer) {
    void win.loadURL(devServer);
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

function registerIpc(): void {
  ipcMain.on(IPC.setInteractive, (_event, interactive: unknown) => {
    if (!overlay || overlay.isDestroyed()) return;
    overlay.setIgnoreMouseEvents(!interactive, { forward: true });
  });

  ipcMain.on(IPC.dragBy, (_event, delta: unknown) => {
    if (!overlay || overlay.isDestroyed()) return;
    if (!isDragDelta(delta)) return;
    const [x, y] = overlay.getPosition() as [number, number];
    const [nextX, nextY] = clampToWorkArea(overlay, x + delta.dx, y + delta.dy);
    overlay.setPosition(nextX, nextY);
  });

  ipcMain.on(IPC.quit, () => app.quit());
}

/** IPC payloads come from the renderer, so validate rather than trust the type annotation. */
function isDragDelta(value: unknown): value is DragDelta {
  if (typeof value !== 'object' || value === null) return false;
  const { dx, dy } = value as Record<string, unknown>;
  return Number.isFinite(dx) && Number.isFinite(dy);
}

function createTray(): void {
  // Placeholder icon until M4 replaces it with the real goblin silhouette.
  tray = new Tray(nativeImage.createEmpty());
  tray.setTitle('👾');
  tray.setToolTip('Token Goblin');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Token Goblin', enabled: false },
      { type: 'separator' },
      { label: 'Quit', click: () => app.quit() },
    ]),
  );
}

// The goblin is the app; closing its window means quitting, including on macOS.
app.on('window-all-closed', () => app.quit());
