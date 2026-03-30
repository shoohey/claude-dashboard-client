# Claude Dashboard - Client Edition

Lightweight desktop app for managing Claude Code projects on Windows.

## Install (Single Command)

Open PowerShell and paste:

```powershell
irm https://raw.githubusercontent.com/shoohey/claude-dashboard/main/client-dist/install.ps1 | iex
```

## Manual Install

```powershell
git clone https://github.com/shoohey/claude-dashboard.git
cd claude-dashboard/client-dist
npm install
npm run build:win
```

The installer will be in the `release/` directory.

## Development

```powershell
npm install
npm run dev
```

## Features

- **Dashboard** - Project cards with local file sync display
- **Client Management** - Add/edit/delete clients
- **Project Management** - Project list with Claude button per project
- **Claude Integration** - Opens PowerShell with `claude --continue` in project directory
- **CLAUDE.md Auto-generation** - Creates memory-enabled CLAUDE.md in each project
- **Past conversations preserved** via `--continue` flag

## Tech Stack

- Electron (Windows native)
- React + Tailwind CSS
- SQLite (local database)
- TypeScript
