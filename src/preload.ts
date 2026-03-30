import { contextBridge, ipcRenderer } from 'electron';

const api = {
  // Clients
  clients: {
    list: () => ipcRenderer.invoke('clients:list'),
    create: (name: string) => ipcRenderer.invoke('clients:create', name),
    update: (id: number, name: string) => ipcRenderer.invoke('clients:update', id, name),
    delete: (id: number) => ipcRenderer.invoke('clients:delete', id),
  },

  // Projects
  projects: {
    list: () => ipcRenderer.invoke('projects:list'),
    create: (clientId: number, name: string, directoryPath: string) =>
      ipcRenderer.invoke('projects:create', clientId, name, directoryPath),
    update: (id: number, data: { name?: string; client_id?: number; directory_path?: string }) =>
      ipcRenderer.invoke('projects:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('projects:delete', id),
  },

  // File system
  fs: {
    listFiles: (dirPath: string) => ipcRenderer.invoke('fs:listFiles', dirPath),
    selectDirectory: () => ipcRenderer.invoke('fs:selectDirectory'),
  },

  // Shell actions
  shell: {
    openClaude: (dirPath: string, projectName: string) =>
      ipcRenderer.invoke('shell:openClaude', dirPath, projectName),
    openDashboardEdit: () => ipcRenderer.invoke('shell:openDashboardEdit'),
    openFolder: (dirPath: string) => ipcRenderer.invoke('shell:openFolder', dirPath),
  },
};

contextBridge.exposeInMainWorld('api', api);
