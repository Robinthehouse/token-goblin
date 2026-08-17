import type { BrowserWindow } from 'electron';

/**
 * Surface renderer problems in the terminal.
 *
 * A transparent overlay fails silently by design: a blank renderer and a
 * working-but-invisible one look identical from the outside. Errors are always
 * reported; set `GOBLIN_DEBUG=1` for the full lifecycle trace.
 */
export function attachDiagnostics(win: BrowserWindow): void {
  const verbose = process.env['GOBLIN_DEBUG'] === '1';
  const { webContents } = win;

  webContents.on('did-fail-load', (_e, code, description, url) => {
    console.error(`[goblin] renderer failed to load (${code} ${description}): ${url}`);
  });

  webContents.on('render-process-gone', (_e, details) => {
    console.error(`[goblin] renderer process gone: ${details.reason}`);
  });

  webContents.on('preload-error', (_e, path, error) => {
    console.error(`[goblin] preload failed (${path}):`, error);
  });

  // Renderer console output has nowhere else to go in a windowless-looking app.
  webContents.on('console-message', (_e, level, message) => {
    if (level >= 2 || verbose) console.log(`[renderer] ${message}`);
  });

  if (!verbose) return;

  win.on('ready-to-show', () => console.log('[goblin] ready-to-show'));
  win.on('show', () => console.log('[goblin] shown'));

  webContents.on('did-finish-load', () => {
    console.log('[goblin] renderer loaded');
    // `did-finish-load` can beat `ready-to-show`, so an immediate visibility
    // read proves nothing. Settle first, then report the state that matters.
    setTimeout(() => {
      const b = win.getBounds();
      console.log(
        `[goblin] settled — ${b.width}x${b.height} at (${b.x}, ${b.y}), ` +
          `visible=${win.isVisible()}, alwaysOnTop=${win.isAlwaysOnTop()}, ` +
          `opacity=${win.getOpacity()}`,
      );
    }, 1500);
  });
}
