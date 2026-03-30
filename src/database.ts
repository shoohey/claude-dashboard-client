import Database from 'better-sqlite3';
import path from 'path';
import { app } from 'electron';
import fs from 'fs';

let db: Database.Database;

export function initDatabase(): Database.Database {
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'claude-dashboard.db');

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      directory_path TEXT NOT NULL DEFAULT '',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );
  `);

  return db;
}

export function getDb(): Database.Database {
  return db;
}

// --- Clients ---

export interface Client {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export function getClients(): Client[] {
  return getDb().prepare('SELECT * FROM clients ORDER BY name').all() as Client[];
}

export function getClient(id: number): Client | undefined {
  return getDb().prepare('SELECT * FROM clients WHERE id = ?').get(id) as Client | undefined;
}

export function createClient(name: string): Client {
  const stmt = getDb().prepare('INSERT INTO clients (name) VALUES (?)');
  const result = stmt.run(name);
  return getClient(result.lastInsertRowid as number)!;
}

export function updateClient(id: number, name: string): Client | undefined {
  getDb().prepare("UPDATE clients SET name = ?, updated_at = datetime('now') WHERE id = ?").run(name, id);
  return getClient(id);
}

export function deleteClient(id: number): void {
  getDb().prepare('DELETE FROM clients WHERE id = ?').run(id);
}

// --- Projects ---

export interface Project {
  id: number;
  client_id: number;
  name: string;
  directory_path: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithClient extends Project {
  client_name: string;
}

export function getProjects(): ProjectWithClient[] {
  return getDb().prepare(`
    SELECT p.*, c.name as client_name
    FROM projects p
    JOIN clients c ON p.client_id = c.id
    ORDER BY c.name, p.name
  `).all() as ProjectWithClient[];
}

export function getProject(id: number): ProjectWithClient | undefined {
  return getDb().prepare(`
    SELECT p.*, c.name as client_name
    FROM projects p
    JOIN clients c ON p.client_id = c.id
    WHERE p.id = ?
  `).get(id) as ProjectWithClient | undefined;
}

export function createProject(clientId: number, name: string, directoryPath: string): ProjectWithClient {
  const stmt = getDb().prepare('INSERT INTO projects (client_id, name, directory_path) VALUES (?, ?, ?)');
  const result = stmt.run(clientId, name, directoryPath);
  return getProject(result.lastInsertRowid as number)!;
}

export function updateProject(id: number, data: { name?: string; client_id?: number; directory_path?: string }): ProjectWithClient | undefined {
  const sets: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) { sets.push('name = ?'); values.push(data.name); }
  if (data.client_id !== undefined) { sets.push('client_id = ?'); values.push(data.client_id); }
  if (data.directory_path !== undefined) { sets.push('directory_path = ?'); values.push(data.directory_path); }

  if (sets.length === 0) return getProject(id);

  sets.push("updated_at = datetime('now')");
  values.push(id);

  getDb().prepare(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`).run(...values);
  return getProject(id);
}

export function deleteProject(id: number): void {
  getDb().prepare('DELETE FROM projects WHERE id = ?').run(id);
}

// --- File Listing ---

export interface FileEntry {
  name: string;
  isDirectory: boolean;
  size: number;
  modified: string;
}

export function listDirectoryFiles(dirPath: string): FileEntry[] {
  try {
    if (!fs.existsSync(dirPath)) return [];

    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    return entries
      .filter(e => !e.name.startsWith('.') && e.name !== 'node_modules')
      .map(entry => {
        const fullPath = path.join(dirPath, entry.name);
        try {
          const stats = fs.statSync(fullPath);
          return {
            name: entry.name,
            isDirectory: entry.isDirectory(),
            size: stats.size,
            modified: stats.mtime.toISOString(),
          };
        } catch {
          return {
            name: entry.name,
            isDirectory: entry.isDirectory(),
            size: 0,
            modified: new Date().toISOString(),
          };
        }
      })
      .sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  } catch {
    return [];
  }
}

// --- CLAUDE.md ---

const CLAUDE_MD_TEMPLATE = (projectName: string) => `# ${projectName}

## メモリの活用
- このプロジェクトで学んだ重要な情報はメモリに保存すること
- 次回の会話ではメモリを確認し、過去の文脈を踏まえて対応する

## 言語
- 日本語で対応する
`;

export function ensureClaudeMd(dirPath: string, projectName: string): boolean {
  try {
    const claudeMdPath = path.join(dirPath, 'CLAUDE.md');
    if (!fs.existsSync(claudeMdPath)) {
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      fs.writeFileSync(claudeMdPath, CLAUDE_MD_TEMPLATE(projectName), 'utf-8');
      return true; // created new
    }
    return false; // already exists
  } catch {
    return false;
  }
}
