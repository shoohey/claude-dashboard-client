import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Button from '../components/Button';
import Modal from '../components/Modal';
import type { Client, Project } from '../types';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formClientId, setFormClientId] = useState<number | ''>('');
  const [formDirPath, setFormDirPath] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([
        window.api.projects.list(),
        window.api.clients.list(),
      ]);
      setProjects(p);
      setClients(c);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingProject(null);
    setFormName('');
    setFormClientId(clients.length > 0 ? clients[0].id : '');
    setFormDirPath('');
    setModalOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditingProject(project);
    setFormName(project.name);
    setFormClientId(project.client_id);
    setFormDirPath(project.directory_path);
    setModalOpen(true);
  };

  const handleSelectDir = async () => {
    const dir = await window.api.fs.selectDirectory();
    if (dir) setFormDirPath(dir);
  };

  const handleSave = async () => {
    const trimmedName = formName.trim();
    if (!trimmedName || !formClientId) return;

    if (editingProject) {
      await window.api.projects.update(editingProject.id, {
        name: trimmedName,
        client_id: formClientId as number,
        directory_path: formDirPath,
      });
    } else {
      await window.api.projects.create(formClientId as number, trimmedName, formDirPath);
    }
    setModalOpen(false);
    resetForm();
    loadData();
  };

  const handleDelete = async (id: number) => {
    await window.api.projects.delete(id);
    setDeleteConfirm(null);
    loadData();
  };

  const handleOpenClaude = (project: Project) => {
    if (project.directory_path) {
      window.api.shell.openClaude(project.directory_path, project.name);
    }
  };

  const resetForm = () => {
    setFormName('');
    setFormClientId('');
    setFormDirPath('');
    setEditingProject(null);
  };

  // Group projects by client
  const grouped = projects.reduce<Record<string, Project[]>>((acc, p) => {
    const key = p.client_name;
    if (!acc[key]) acc[key] = [];
    acc[key].push(p);
    return acc;
  }, {});

  return (
    <div className="p-6">
      <Header
        title="Projects"
        subtitle={`${projects.length} project${projects.length !== 1 ? 's' : ''}`}
        action={
          <Button size="sm" onClick={openCreate} disabled={clients.length === 0}>
            <PlusIcon />
            Add Project
          </Button>
        }
      />

      {clients.length === 0 && !loading && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Add a client first before creating projects.
        </div>
      )}

      {loading ? (
        <div className="text-center py-20 text-text-secondary text-sm">Loading...</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-12 h-12 rounded-xl bg-surface mx-auto mb-4 flex items-center justify-center">
            <svg className="w-6 h-6 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <p className="text-sm text-text-secondary">No projects yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([clientName, clientProjects]) => (
            <div key={clientName}>
              <h2 className="text-xs font-medium text-text-secondary uppercase tracking-wider mb-2 px-1">
                {clientName}
              </h2>
              <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
                {clientProjects.map((project, i) => (
                  <div
                    key={project.id}
                    className={`flex items-center justify-between px-4 py-3 hover:bg-surface/30 transition-colors ${
                      i < clientProjects.length - 1 ? 'border-b border-border/50' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-text-primary truncate">{project.name}</p>
                      {project.directory_path && (
                        <p className="text-[10px] text-text-secondary font-mono truncate mt-0.5">
                          {project.directory_path}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 ml-4 flex-shrink-0">
                      {deleteConfirm === project.id ? (
                        <>
                          <span className="text-xs text-red-600 mr-1">Delete?</span>
                          <Button variant="danger" size="sm" onClick={() => handleDelete(project.id)}>Yes</Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>No</Button>
                        </>
                      ) : (
                        <>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(project)}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(project.id)}>
                            <TrashIcon />
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleOpenClaude(project)}
                            disabled={!project.directory_path}
                          >
                            <ClaudeIcon />
                            Claude
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingProject ? 'Edit Project' : 'New Project'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Client</label>
            <select
              value={formClientId}
              onChange={(e) => setFormClientId(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy bg-white"
            >
              <option value="">Select client</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Project Name</label>
            <input
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="Enter project name"
              className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Directory Path</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formDirPath}
                onChange={(e) => setFormDirPath(e.target.value)}
                placeholder="C:\Projects\my-project"
                className="flex-1 px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy font-mono text-xs"
              />
              <Button variant="secondary" size="sm" onClick={handleSelectDir}>
                Browse
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => { setModalOpen(false); resetForm(); }}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={!formName.trim() || !formClientId}>
              {editingProject ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="w-3.5 h-3.5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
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
