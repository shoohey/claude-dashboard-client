import { app, BrowserWindow, ipcMain, dialog, shell } from 'electron';
import path from 'path';
import { exec } from 'child_process';
import {
  initDatabase,
  getClients, createClient, updateClient, deleteClient,
  getProjects, createProject, updateProject, deleteProject,
  listDirectoryFiles, ensureClaudeMd,
} from './database';

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#ffffff',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    frame: true,
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  // Load from vite dev server or built files
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

// --- IPC Handlers ---

function registerIpcHandlers() {
  // Clients
  ipcMain.handle('clients:list', () => getClients());
  ipcMain.handle('clients:create', (_e, name: string) => createClient(name));
  ipcMain.handle('clients:update', (_e, id: number, name: string) => updateClient(id, name));
  ipcMain.handle('clients:delete', (_e, id: number) => { deleteClient(id); return true; });

  // Projects
  ipcMain.handle('projects:list', () => getProjects());
  ipcMain.handle('projects:create', (_e, clientId: number, name: string, directoryPath: string) =>
    createProject(clientId, name, directoryPath)
  );
  ipcMain.handle('projects:update', (_e, id: number, data: any) => updateProject(id, data));
  ipcMain.handle('projects:delete', (_e, id: number) => { deleteProject(id); return true; });

  // File system
  ipcMain.handle('fs:listFiles', (_e, dirPath: string) => listDirectoryFiles(dirPath));

  ipcMain.handle('fs:selectDirectory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openDirectory'],
    });
    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  // Shell actions
  ipcMain.handle('shell:openClaude', (_e, dirPath: string, projectName: string) => {
    // Ensure CLAUDE.md exists
    ensureClaudeMd(dirPath, projectName);

    const isWin = process.platform === 'win32';
    if (isWin) {
      // Windows: open PowerShell with claude --continue
      const escaped = dirPath.replace(/'/g, "''");
      exec(`start powershell -NoExit -Command "cd '${escaped}'; claude --continue"`, (err) => {
        if (err) console.error('Failed to open PowerShell:', err);
      });
    } else {
      // macOS: open Terminal with claude --continue
      const script = `tell application "Terminal"
        activate
        do script "cd '${dirPath.replace(/'/g, "\\'")}' && claude --continue"
      end tell`;
      exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`, (err) => {
        if (err) {
          // Fallback: try direct exec
          exec(`open -a Terminal "${dirPath}"`, (err2) => {
            if (err2) console.error('Failed to open Terminal:', err2);
          });
        }
      });
    }
    return true;
  });

  ipcMain.handle('shell:openDashboardEdit', () => {
    const dashboardDir = path.dirname(app.getAppPath());
    const isWin = process.platform === 'win32';

    if (isWin) {
      const escaped = dashboardDir.replace(/'/g, "''");
      exec(`start powershell -NoExit -Command "cd '${escaped}'; claude"`, (err) => {
        if (err) console.error('Failed to open PowerShell:', err);
      });
    } else {
      const script = `tell application "Terminal"
        activate
        do script "cd '${dashboardDir.replace(/'/g, "\\'")}' && claude"
      end tell`;
      exec(`osascript -e '${script.replace(/'/g, "'\\''")}'`, (err) => {
        if (err) console.error('Failed to open Terminal:', err);
      });
    }
    return true;
  });

  ipcMain.handle('shell:openFolder', (_e, dirPath: string) => {
    shell.openPath(dirPath);
    return true;
  });
}

// --- App Lifecycle ---

app.whenReady().then(() => {
  initDatabase();
  registerIpcHandlers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
