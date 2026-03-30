export interface Client {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: number;
  client_id: number;
  name: string;
  directory_path: string;
  created_at: string;
  updated_at: string;
  client_name: string;
}

export interface FileEntry {
  name: string;
  isDirectory: boolean;
  size: number;
  modified: string;
}

declare global {
  interface Window {
    api: {
      clients: {
        list: () => Promise<Client[]>;
        create: (name: string) => Promise<Client>;
        update: (id: number, name: string) => Promise<Client>;
        delete: (id: number) => Promise<boolean>;
      };
      projects: {
        list: () => Promise<Project[]>;
        create: (clientId: number, name: string, directoryPath: string) => Promise<Project>;
        update: (id: number, data: { name?: string; client_id?: number; directory_path?: string }) => Promise<Project>;
        delete: (id: number) => Promise<boolean>;
      };
      fs: {
        listFiles: (dirPath: string) => Promise<FileEntry[]>;
        selectDirectory: () => Promise<string | null>;
      };
      shell: {
        openClaude: (dirPath: string, projectName: string) => Promise<boolean>;
        openDashboardEdit: () => Promise<boolean>;
        openFolder: (dirPath: string) => Promise<boolean>;
      };
    };
  }
}

export {};
