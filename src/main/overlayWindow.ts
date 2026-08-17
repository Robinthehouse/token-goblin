import { BrowserWindow, screen, app } from 'electron';
import { join } from 'node:path';

/** Window is square and generous: the goblin needs room to squash, hop and hold up a sign. */
export const OVERLAY_SIZE = 320;

/**
 * The pet lives in a transparent, frameless, always-on-top window.
 *
 * The window is mostly empty space, so it starts click-through
 * (`setIgnoreMouseEvents`). `forward: true` keeps delivering mousemove to the
 * renderer even while clicks pass through, which is what lets the renderer
 * hit-test the goblin and call back to re-enable interaction. Without that
 * flag the renderer goes blind the moment it becomes click-through and can
 * never ask to be clickable again.
 */
export function createOverlayWindow(): BrowserWindow {
  const { workArea } = screen.getPrimaryDisplay();

  const win = new BrowserWindow({
    width: OVERLAY_SIZE,
    height: OVERLAY_SIZE,
    x: workArea.x + workArea.width - OVERLAY_SIZE - 40,
    y: workArea.y + workArea.height - OVERLAY_SIZE - 40,
    transparent: true,
    frame: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    skipTaskbar: true,
    // 'panel' lets the window float over fullscreen apps on macOS.
    type: process.platform === 'darwin' ? 'panel' : undefined,
    show: false,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });

  // Never steal focus — the user is working in another app.
  win.on('focus', () => win.blur());

  win.once('ready-to-show', () => win.showInactive());

  return win;
}

/** Keep the goblin fully on-screen when it is dragged or nudged. */
export function clampToWorkArea(win: BrowserWindow, x: number, y: number): [number, number] {
  const { workArea } = screen.getDisplayNearestPoint({ x, y });
  const maxX = workArea.x + workArea.width - OVERLAY_SIZE;
  const maxY = workArea.y + workArea.height - OVERLAY_SIZE;
  return [
    Math.round(Math.min(Math.max(x, workArea.x), maxX)),
    Math.round(Math.min(Math.max(y, workArea.y), maxY)),
  ];
}

/** macOS: no Dock icon — the goblin and the tray are the whole UI. */
export function hideFromDock(): void {
  if (process.platform === 'darwin') app.dock?.hide();
}
