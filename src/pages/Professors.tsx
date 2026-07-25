import React, { useEffect, useMemo, useState } from 'react';
import { Professor, ProfessorAvailability } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';

type ApiProfessorRow = {
  id: number;
  first_name: string;
  last_name: string;
  email: string | null;
  specialty: string;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

type ApiAvailabilityRow = {
  id: number;
  professor_id: number;
  day_date: string;
  start_time: string;
  end_time: string;
};

function apiProfessorToUi(row: ApiProfessorRow): Professor {
  return {
    id: String(row.id),
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email ?? '',
    specialty: row.specialty,
    availability: [],
    isArchived: row.is_archived,
    archivedAt: row.archived_at ?? undefined,
    archivedBy: row.archived_by !== null ? String(row.archived_by) : undefined,
  };
}

export function Professors() {
  const { state } = useAuth();
  const [items, setItems] = useState<Professor[]>([]);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingProfessorId, setEditingProfessorId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [availability, setAvailability] = useState<ProfessorAvailability[]>([]);
  const [availabilityError, setAvailabilityError] = useState<string>('');
  const [isAvailabilityLoading, setIsAvailabilityLoading] = useState(false);
  const [availabilityForm, setAvailabilityForm] = useState({
    dayDate: new Date().toISOString().slice(0, 10),
    startTime: '08:00',
    endTime: '17:00',
  });
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    specialty: '',
  });

  const loadAvailability = async (professorId: string) => {
    if (!state.token) return;
    setAvailabilityError('');
    setIsAvailabilityLoading(true);
    try {
      const r = await fetch(`${API_BASE_URL}/api/professors/${professorId}/availability`, {
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });
      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur chargement disponibilités (${r.status})`);
      }

      const rows = (await r.json()) as ApiAvailabilityRow[];
      const mapped: ProfessorAvailability[] = rows.map((x) => ({
        id: String(x.id),
        professorId: String(x.professor_id),
        dayDate: String(x.day_date).slice(0, 10),
        startTime: String(x.start_time).slice(0, 5),
        endTime: String(x.end_time).slice(0, 5),
      }));
      setAvailability(mapped);
    } catch (e: any) {
      setAvailabilityError(e?.message || 'Erreur');
      setAvailability([]);
    } finally {
      setIsAvailabilityLoading(false);
    }
  };

  useEffect(() => {
    if (!state.token) return;
    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    fetch(`${API_BASE_URL}/api/professors`, {
      headers: {
        Authorization: `Bearer ${state.token}`,
      },
      signal: controller.signal,
    })
      .then(async (r) => {
        if (!r.ok) {
          const msg = (await r.json().catch(() => null))?.message;
          throw new Error(msg || `Erreur chargement (${r.status})`);
        }
        return (await r.json()) as ApiProfessorRow[];
      })
      .then((rows) => setItems(rows.map(apiProfessorToUi)))
      .catch((e: any) => {
        if (e?.name === 'AbortError') return;
        setError(e?.message || 'Erreur');
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [state.token]);

  const active = useMemo(() => {
    const activeProfs = items.filter((p) => !p.isArchived);
    if (!searchQuery.trim()) return activeProfs;
    const query = searchQuery.toLowerCase();
    return activeProfs.filter((p) => 
      p.firstName.toLowerCase().includes(query) ||
      p.lastName.toLowerCase().includes(query) ||
      (p.email && p.email.toLowerCase().includes(query)) ||
      (p.specialty && p.specialty.toLowerCase().includes(query))
    );
  }, [items, searchQuery]);

  const archived = useMemo(() => {
    const archivedProfs = items.filter((p) => p.isArchived);
    if (!searchQuery.trim()) return archivedProfs;
    const query = searchQuery.toLowerCase();
    return archivedProfs.filter((p) => 
      p.firstName.toLowerCase().includes(query) ||
      p.lastName.toLowerCase().includes(query) ||
      (p.email && p.email.toLowerCase().includes(query)) ||
      (p.specialty && p.specialty.toLowerCase().includes(query))
    );
  }, [items, searchQuery]);

  const startCreate = () => {
    setError('');
    setEditingProfessorId(null);
    setForm({ firstName: '', lastName: '', email: '', specialty: '' });
    setAvailability([]);
    setAvailabilityError('');
  };

  const startEdit = (p: Professor) => {
    setError('');
    setEditingProfessorId(p.id);
    setForm({ firstName: p.firstName ?? '', lastName: p.lastName ?? '', email: p.email ?? '', specialty: p.specialty ?? '' });
    setAvailabilityForm({
      dayDate: new Date().toISOString().slice(0, 10),
      startTime: '08:00',
      endTime: '17:00',
    });
    void loadAvailability(p.id);
  };

  useEffect(() => {
    if (!editingProfessorId) return;
    if (!state.token) return;
    void loadAvailability(editingProfessorId);
  }, [editingProfessorId, state.token]);

  const onAddAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    setAvailabilityError('');
    try {
      if (!state.token) throw new Error('Non authentifié');
      if (!editingProfessorId) throw new Error('Professeur introuvable');

      const r = await fetch(`${API_BASE_URL}/api/professors/${editingProfessorId}/availability`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          dayDate: availabilityForm.dayDate,
          startTime: availabilityForm.startTime,
          endTime: availabilityForm.endTime,
        }),
      });

      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur ajout (${r.status})`);
      }

      await loadAvailability(editingProfessorId);
    } catch (err: any) {
      setAvailabilityError(err?.message || 'Erreur');
    }
  };

  const onDeleteAvailability = async (availabilityId: string) => {
    setAvailabilityError('');
    try {
      if (!state.token) throw new Error('Non authentifié');
      if (!editingProfessorId) throw new Error('Professeur introuvable');

      const r = await fetch(
        `${API_BASE_URL}/api/professors/${editingProfessorId}/availability/${availabilityId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        }
      );

      if (!r.ok && r.status !== 204) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur suppression (${r.status})`);
      }

      await loadAvailability(editingProfessorId);
    } catch (err: any) {
      setAvailabilityError(err?.message || 'Erreur');
    }
  };

  const refetch = async () => {
    if (!state.token) return;
    setIsLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_BASE_URL}/api/professors`, {
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });
      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur chargement (${r.status})`);
      }
      const rows = (await r.json()) as ApiProfessorRow[];
      setItems(rows.map(apiProfessorToUi));
    } catch (e: any) {
      setError(e?.message || 'Erreur');
    } finally {
      setIsLoading(false);
    }
  };

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation des champs
    if (!form.firstName.trim()) {
      setError('Le prénom du professeur est requis');
      return;
    }
    if (form.firstName.trim().length < 2) {
      setError('Le prénom doit contenir au moins 2 caractères');
      return;
    }
    if (!form.lastName.trim()) {
      setError('Le nom du professeur est requis');
      return;
    }
    if (form.lastName.trim().length < 2) {
      setError('Le nom doit contenir au moins 2 caractères');
      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('L\'email du professeur n\'est pas valide');
      return;
    }
    if (form.specialty && form.specialty.trim().length < 3) {
      setError('La spécialité doit contenir au moins 3 caractères');
      return;
    }
    
    try {
      if (!state.token) throw new Error('Non authentifié');

      const url = editingProfessorId
        ? `${API_BASE_URL}/api/professors/${editingProfessorId}`
        : `${API_BASE_URL}/api/professors`;
      const method = editingProfessorId ? 'PUT' : 'POST';

      const r = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          specialty: form.specialty,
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

  const onArchive = async (id: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/professors/${id}/archive`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur archivage (${r.status})`);
      }

      await refetch();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onUnarchive = async (id: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/professors/${id}/unarchive`, {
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

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Professeurs</h1>
        <p className="text-gray-600">Gestion des professeurs</p>
      </div>

      <div className="panel p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{editingProfessorId ? 'Modifier un professeur' : 'Créer un professeur'}</h2>
        {error && <div className="mb-4 text-sm text-red-600">{error}</div>}
        {isLoading && <div className="mb-4 text-sm text-gray-600">Chargement...</div>}
        <form className="grid grid-cols-1 md:grid-cols-4 gap-4" onSubmit={onCreate}>
          <div>
            <label htmlFor="professor-first-name" className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
            <input
              id="professor-first-name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })} 
              required 
              minLength={2}
              maxLength={50}
              placeholder="Prénom du professeur"
            />
          </div>
          <div>
            <label htmlFor="professor-last-name" className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              id="professor-last-name"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })} 
              required 
              minLength={2}
              maxLength={50}
              placeholder="Nom du professeur"
            />
          </div>
          <div>
            <label htmlFor="professor-specialty" className="block text-sm font-medium text-gray-700 mb-1">Spécialité</label>
            <input
              id="professor-specialty"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.specialty}
              onChange={(e) => setForm({ ...form, specialty: e.target.value })} 
              maxLength={100}
              placeholder="Ex: Mathématiques, Informatique"
            />
          </div>
          <div>
            <label htmlFor="professor-email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              id="professor-email"
              type="email"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} 
              maxLength={255}
              placeholder="prof@collegecite.ca"
            />
          </div>
          <div className="md:col-span-4">
            <div className="flex items-center justify-end gap-3">
              <button className="btn-primary" type="submit">{editingProfessorId ? 'Enregistrer' : 'Créer'}</button>
              {editingProfessorId && (
                <button
                  type="button"
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors"
                  onClick={startCreate}
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </form>

        {editingProfessorId && (
          <div className="mt-6">
            <h3 className="text-md font-semibold text-gray-900 mb-3">Disponibilités</h3>
            {availabilityError && <div className="mb-3 text-sm text-red-600">{availabilityError}</div>}
            {isAvailabilityLoading && <div className="mb-3 text-sm text-gray-600">Chargement...</div>}

            <form className="grid grid-cols-1 md:grid-cols-4 gap-3" onSubmit={onAddAvailability}>
              <div>
                <label htmlFor="professor-availability-date" className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  id="professor-availability-date"
                  type="date"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={availabilityForm.dayDate}
                  onChange={(e) => setAvailabilityForm((f) => ({ ...f, dayDate: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="professor-availability-start" className="block text-sm font-medium text-gray-700 mb-1">Début</label>
                <input
                  id="professor-availability-start"
                  type="time"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={availabilityForm.startTime}
                  onChange={(e) => setAvailabilityForm((f) => ({ ...f, startTime: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="professor-availability-end" className="block text-sm font-medium text-gray-700 mb-1">Fin</label>
                <input
                  id="professor-availability-end"
                  type="time"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={availabilityForm.endTime}
                  onChange={(e) => setAvailabilityForm((f) => ({ ...f, endTime: e.target.value }))}
                  required
                />
              </div>
              <div className="flex items-end justify-end">
                <button className="btn-primary" type="submit">Ajouter</button>
              </div>
            </form>

            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-600">
                    <th className="py-2">Date</th>
                    <th className="py-2">Plage</th>
                    <th className="py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {availability.map((a) => (
                    <tr key={a.id} className="border-t border-gray-100">
                      <td className="py-2 font-medium text-gray-900">{a.dayDate}</td>
                      <td className="py-2 text-gray-700">{a.startTime} - {a.endTime}</td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          className="text-sm text-red-600 hover:text-red-700"
                          onClick={() => onDeleteAvailability(a.id)}
                        >
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  ))}
                  {availability.length === 0 && !isAvailabilityLoading && (
                    <tr><td className="py-3 text-gray-500" colSpan={3}>Aucune disponibilité.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
            placeholder="Rechercher un professeur (nom, prénom, email, spécialité)..."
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
            {active.length + archived.length} résultat(s) trouvé(s)
          </p>
        )}
      </div>

      <div className="panel p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Professeurs actifs</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Nom</th>
                <th className="py-2">Email</th>
                <th className="py-2">Spécialité</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {active.map((p) => (
                <tr key={p.id} className="border-t border-gray-100">
                  <td className="py-2 font-medium">{p.lastName} {p.firstName}</td>
                  <td className="py-2">{p.email || '-'}</td>
                  <td className="py-2">{p.specialty || '-'}</td>
                  <td className="py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        type="button"
                        onClick={() => startEdit(p)}
                      >
                        Modifier
                      </button>
                      <button
                        className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                        type="button"
                        onClick={() => onArchive(p.id)}
                      >
                        Archiver
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {active.length === 0 && (
                <tr><td className="py-3 text-gray-500" colSpan={4}>Aucun professeur.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Professeurs archivés</h2>
        {archived.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun professeur archivé.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2">Nom</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Spécialité</th>
                  <th className="py-2">Archivé</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {archived.map((p) => (
                  <tr key={p.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 font-medium text-gray-900">{p.lastName} {p.firstName}</td>
                    <td className="py-2 text-gray-700">{p.email || '-'}</td>
                    <td className="py-2 text-gray-700">{p.specialty || '-'}</td>
                    <td className="py-2 text-xs text-gray-500">{p.archivedAt ? new Date(p.archivedAt).toLocaleString() : ''}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        onClick={() => onUnarchive(p.id)}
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
