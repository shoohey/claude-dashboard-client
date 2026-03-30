import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Button from '../components/Button';
import type { Project, FileEntry } from '../types';

interface ProjectCardData {
  project: Project;
  files: FileEntry[];
  loading: boolean;
}

export default function DashboardPage() {
  const [cards, setCards] = useState<ProjectCardData[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const projects = await window.api.projects.list();
      const cardData: ProjectCardData[] = projects.map((p) => ({
        project: p,
        files: [],
        loading: true,
      }));
      setCards(cardData);
      setLoading(false);

      // Load files for each project in parallel
      const updated = await Promise.all(
        projects.map(async (p) => {
          let files: FileEntry[] = [];
          if (p.directory_path) {
            try {
              files = await window.api.fs.listFiles(p.directory_path);
            } catch {}
          }
          return { project: p, files, loading: false };
        })
      );
      setCards(updated);
    } catch {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleOpenClaude = (project: Project) => {
    if (project.directory_path) {
      window.api.shell.openClaude(project.directory_path, project.name);
    }
  };

  const handleOpenFolder = (dirPath: string) => {
    window.api.shell.openFolder(dirPath);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '--';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="p-6">
      <Header
        title="Dashboard"
        subtitle={`${cards.length} project${cards.length !== 1 ? 's' : ''}`}
        action={
          <Button variant="ghost" size="sm" onClick={loadProjects}>
            <RefreshIcon />
            Refresh
          </Button>
        }
      />

      {loading && cards.length === 0 ? (
        <div className="text-center py-20 text-text-secondary text-sm">Loading...</div>
      ) : cards.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {cards.map((card) => (
            <div
              key={card.project.id}
              className="bg-white rounded-xl border border-border shadow-sm overflow-hidden"
            >
              {/* Card Header */}
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-text-primary truncate">
                    {card.project.name}
                  </h3>
                  <p className="text-xs text-text-secondary truncate mt-0.5">
                    {card.project.client_name}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                  {card.project.directory_path && (
                    <button
                      onClick={() => handleOpenFolder(card.project.directory_path)}
                      className="text-text-secondary hover:text-text-primary transition-colors p-1"
                      title="Open folder"
                    >
                      <FolderIcon />
                    </button>
                  )}
                  <Button
                    size="sm"
                    onClick={() => handleOpenClaude(card.project)}
                    disabled={!card.project.directory_path}
                  >
                    <ClaudeIcon />
                    Claude
                  </Button>
                </div>
              </div>

              {/* File List */}
              <div className="px-4 py-2 max-h-48 overflow-y-auto">
                {card.loading ? (
                  <p className="text-xs text-text-secondary py-2">Loading files...</p>
                ) : !card.project.directory_path ? (
                  <p className="text-xs text-text-secondary py-2">No directory set</p>
                ) : card.files.length === 0 ? (
                  <p className="text-xs text-text-secondary py-2">Empty directory</p>
                ) : (
                  <table className="w-full text-xs">
                    <tbody>
                      {card.files.slice(0, 15).map((f) => (
                        <tr key={f.name} className="border-b border-border/50 last:border-0">
                          <td className="py-1.5 pr-2">
                            <span className="flex items-center gap-1.5 text-text-primary">
                              {f.isDirectory ? (
                                <FolderSmallIcon />
                              ) : (
                                <FileSmallIcon />
                              )}
                              <span className="truncate">{f.name}</span>
                            </span>
                          </td>
                          <td className="py-1.5 text-right text-text-secondary whitespace-nowrap">
                            {f.isDirectory ? '--' : formatSize(f.size)}
                          </td>
                        </tr>
                      ))}
                      {card.files.length > 15 && (
                        <tr>
                          <td colSpan={2} className="py-1.5 text-text-secondary text-center">
                            +{card.files.length - 15} more
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Card Footer */}
              {card.project.directory_path && (
                <div className="px-4 py-2 border-t border-border/50 bg-surface/50">
                  <p className="text-[10px] text-text-secondary truncate font-mono">
                    {card.project.directory_path}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-20">
      <div className="w-12 h-12 rounded-xl bg-surface mx-auto mb-4 flex items-center justify-center">
        <svg className="w-6 h-6 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
      </div>
      <p className="text-sm text-text-secondary">No projects yet.</p>
      <p className="text-xs text-text-secondary mt-1">
        Add clients and projects in the sidebar to get started.
      </p>
    </div>
  );
}

function RefreshIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  );
}

function ClaudeIcon() {
  return (
    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-2h2v2zm0-4h-2V7h2v6zm4 4h-2v-2h2v2zm0-4h-2V7h2v6z" />
    </svg>
  );
}

function FolderIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
    </svg>
  );
}

function FolderSmallIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-navy/60 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
    </svg>
  );
}

function FileSmallIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-text-secondary/60 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  );
}
