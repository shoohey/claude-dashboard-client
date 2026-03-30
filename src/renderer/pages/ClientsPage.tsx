import React, { useEffect, useState } from 'react';
import Header from '../components/Header';
import Button from '../components/Button';
import Modal from '../components/Modal';
import type { Client } from '../types';

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const loadClients = async () => {
    setLoading(true);
    try {
      const data = await window.api.clients.list();
      setClients(data);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadClients();
  }, []);

  const openCreate = () => {
    setEditingClient(null);
    setName('');
    setModalOpen(true);
  };

  const openEdit = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    if (editingClient) {
      await window.api.clients.update(editingClient.id, trimmed);
    } else {
      await window.api.clients.create(trimmed);
    }
    setModalOpen(false);
    setName('');
    setEditingClient(null);
    loadClients();
  };

  const handleDelete = async (id: number) => {
    await window.api.clients.delete(id);
    setDeleteConfirm(null);
    loadClients();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
  };

  return (
    <div className="p-6">
      <Header
        title="Clients"
        subtitle={`${clients.length} client${clients.length !== 1 ? 's' : ''}`}
        action={
          <Button size="sm" onClick={openCreate}>
            <PlusIcon />
            Add Client
          </Button>
        }
      />

      {loading ? (
        <div className="text-center py-20 text-text-secondary text-sm">Loading...</div>
      ) : clients.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-12 h-12 rounded-xl bg-surface mx-auto mb-4 flex items-center justify-center">
            <svg className="w-6 h-6 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </div>
          <p className="text-sm text-text-secondary">No clients yet.</p>
          <p className="text-xs text-text-secondary mt-1">Click "Add Client" to create your first client.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-surface/50">
                <th className="text-left px-4 py-3 font-medium text-text-secondary text-xs uppercase tracking-wider">Name</th>
                <th className="text-left px-4 py-3 font-medium text-text-secondary text-xs uppercase tracking-wider">Created</th>
                <th className="text-right px-4 py-3 font-medium text-text-secondary text-xs uppercase tracking-wider w-32">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id} className="border-b border-border/50 last:border-0 hover:bg-surface/30 transition-colors">
                  <td className="px-4 py-3 text-text-primary font-medium">{client.name}</td>
                  <td className="px-4 py-3 text-text-secondary text-xs">
                    {new Date(client.created_at).toLocaleDateString('ja-JP')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {deleteConfirm === client.id ? (
                      <span className="flex items-center justify-end gap-2">
                        <span className="text-xs text-red-600">Delete?</span>
                        <Button variant="danger" size="sm" onClick={() => handleDelete(client.id)}>Yes</Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(null)}>No</Button>
                      </span>
                    ) : (
                      <span className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEdit(client)}>
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(client.id)}>
                          <TrashIcon />
                        </Button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setEditingClient(null); setName(''); }}
        title={editingClient ? 'Edit Client' : 'New Client'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Client Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter client name"
              className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-navy/20 focus:border-navy"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => { setModalOpen(false); setEditingClient(null); }}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave} disabled={!name.trim()}>
              {editingClient ? 'Update' : 'Create'}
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
