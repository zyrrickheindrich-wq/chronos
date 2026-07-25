import React, { useEffect, useMemo, useState } from 'react';
import { Room } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';

type ApiRoomRow = {
  id: number;
  name: string;
  type: string;
  capacity: number;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

function apiRoomToUi(row: ApiRoomRow): Room {
  return {
    id: String(row.id),
    name: row.name,
    type: row.type,
    capacity: row.capacity,
    isArchived: row.is_archived,
    archivedAt: row.archived_at ?? undefined,
    archivedBy: row.archived_by !== null ? String(row.archived_by) : undefined,
  };
}

export function Rooms() {
  const { state } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [form, setForm] = useState({ name: '', type: 'classe', capacity: 30 });

  const refetch = async () => {
    if (!state.token) return;
    setIsLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_BASE_URL}/api/rooms`, {
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });
      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur chargement (${r.status})`);
      }
      const rows = (await r.json()) as ApiRoomRow[];
      setRooms(rows.map(apiRoomToUi));
    } catch (e: any) {
      setError(e?.message || 'Erreur');
    } finally {
      setIsLoading(false);
    }
  };

  const onUnarchive = async (roomId: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/rooms/${roomId}/unarchive`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur désarchivage (${r.status})`);
      }

      await refetch();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  useEffect(() => {
    if (!state.token) return;
    void refetch();
  }, [state.token]);

  const activeRooms = useMemo(() => {
    const active = rooms.filter((r) => !r.isArchived);
    if (!searchQuery.trim()) return active;
    const query = searchQuery.toLowerCase();
    return active.filter((r) => 
      r.name.toLowerCase().includes(query) ||
      r.type.toLowerCase().includes(query)
    );
  }, [rooms, searchQuery]);

  const archivedRooms = useMemo(() => {
    const archived = rooms.filter((r) => r.isArchived);
    if (!searchQuery.trim()) return archived;
    const query = searchQuery.toLowerCase();
    return archived.filter((r) => 
      r.name.toLowerCase().includes(query) ||
      r.type.toLowerCase().includes(query)
    );
  }, [rooms, searchQuery]);

  const startCreate = () => {
    setError('');
    setEditingRoomId(null);
    setForm({ name: '', type: 'classe', capacity: 30 });
  };

  const startEdit = (r: Room) => {
    setError('');
    setEditingRoomId(r.id);
    setForm({ name: r.name, type: r.type, capacity: r.capacity });
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation des champs
    if (!form.name.trim()) {
      setError('Le nom de la salle est requis');
      return;
    }
    if (form.name.trim().length < 2) {
      setError('Le nom doit contenir au moins 2 caractères');
      return;
    }
    if (form.capacity < 1 || form.capacity > 1000) {
      setError('La capacité doit être entre 1 et 1000 personnes');
      return;
    }
    
    try {
      if (!state.token) throw new Error('Non authentifié');

      const url = editingRoomId
        ? `${API_BASE_URL}/api/rooms/${editingRoomId}`
        : `${API_BASE_URL}/api/rooms`;

      const method = editingRoomId ? 'PUT' : 'POST';

      const r = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          name: form.name,
          type: form.type,
          capacity: Number(form.capacity),
        }),
      });

      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur sauvegarde (${r.status})`);
      }

      startCreate();
      await refetch();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onArchive = async (roomId: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/rooms/${roomId}/archive`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur archivage (${r.status})`);
      }

      if (editingRoomId === roomId) startCreate();
      await refetch();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Salles</h1>
        <p className="text-gray-600">Gestion des salles</p>
      </div>

      <div className="panel p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {editingRoomId ? 'Modifier une salle' : 'Créer une salle'}
            </h2>
            <div className="text-sm text-gray-500">CRUD + archivage.</div>
          </div>
        </div>
        {error && <div className="mb-4 bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-center">
          <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>}
        {isLoading && <div className="mb-4 text-sm text-gray-600">Chargement...</div>}
        <form className="mt-6 grid grid-cols-1 md:grid-cols-1 gap-4" onSubmit={onCreate}>
          <div>
            <label htmlFor="room-name" className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              id="room-name"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} 
              required 
              minLength={2}
              maxLength={100}
              placeholder="Ex: Salle A101"
            />
          </div>
          <div>
            <label htmlFor="room-type" className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <select id="room-type" className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="classe">Classe</option>
              <option value="labo">Labo</option>
            </select>
          </div>
          <div>
            <label htmlFor="room-capacity" className="block text-sm font-medium text-gray-700 mb-1">Capacité</label>
            <input
              id="room-capacity"
              type="number"
              min={1}
              max={1000}
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm" 
              value={form.capacity} 
              onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} 
              required 
            />
          </div>
          <div className="flex items-end justify-end gap-3 mt-4">
            <button className="btn-primary" type="submit">{editingRoomId ? 'Enregistrer' : 'Créer'}</button>
            {editingRoomId && (
              <button type="button" className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors" onClick={startCreate}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Barre de recherche */}
      <div className="panel p-4 mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent sm:text-sm"
            placeholder="Rechercher une salle (nom, type)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
              onClick={() => setSearchQuery('')}
            >
              <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="mt-2 text-sm text-gray-600">
            {activeRooms.length + archivedRooms.length} résultat(s) trouvé(s)
          </p>
        )}
      </div>

      <div className="panel p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Salles actives</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Nom</th>
                <th className="py-2">Type</th>
                <th className="py-2">Capacité</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {activeRooms.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2 font-medium text-gray-900">{r.name}</td>
                  <td className="py-2">
                    <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700 capitalize">
                      {r.type}
                    </span>
                  </td>
                  <td className="py-2 text-gray-600">{r.capacity}</td>
                  <td className="py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors" type="button" onClick={() => startEdit(r)}>
                        Modifier
                      </button>
                      <button className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors" type="button" onClick={() => onArchive(r.id)}>
                        Archiver
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {activeRooms.length === 0 && (
                <tr><td className="py-3 text-gray-500 text-center" colSpan={4}>Aucune salle.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel p-6 mt-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Salles archivées</h2>
        {archivedRooms.length === 0 ? (
          <p className="text-sm text-gray-500">Aucune salle archivée.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2">Nom</th>
                  <th className="py-2">Type</th>
                  <th className="py-2">Capacité</th>
                  <th className="py-2">Archivée</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {archivedRooms.map((r) => (
                  <tr key={r.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 font-medium text-gray-900">{r.name}</td>
                    <td className="py-2">
                      <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700">
                        {r.type}
                      </span>
                    </td>
                    <td className="py-2 text-gray-600">{r.capacity}</td>
                    <td className="py-2 text-xs text-gray-500">
                      {r.archivedAt ? new Date(r.archivedAt).toLocaleString() : ''}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        onClick={() => onUnarchive(r.id)}
                      >
                        Désarchiver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
