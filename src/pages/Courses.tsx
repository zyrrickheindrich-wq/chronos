import React, { useEffect, useMemo, useState } from 'react';
import { Course } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';

const VALID_SESSIONS = ['Hiver', 'Été', 'Automne', 'Printemps'] as const;

type ApiCourseRow = {
  id: number;
  name: string;
  code: string;
  duration_minutes: number;
  program: string | null;
  study_level: string | null;
  required_room_type: string;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

function apiCourseToUi(row: ApiCourseRow): Course {
  return {
    id: String(row.id),
    name: row.name,
    code: row.code,
    duration: row.duration_minutes,
    program: row.program ?? '',
    studyLevel: row.study_level ?? '',
    requiredRoomType: row.required_room_type,
    isArchived: row.is_archived,
    archivedAt: row.archived_at ?? undefined,
    archivedBy: row.archived_by !== null ? String(row.archived_by) : undefined,
  };
}

export function Courses() {
  const { state } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [form, setForm] = useState({
    name: '',
    code: '',
    duration: 180,
    program: '',
    studyLevel: '',
    requiredRoomType: 'classe',
  });

  useEffect(() => {
    // Bloquer l'appel API si pas authentifié
    if (!state.token) return;

    const controller = new AbortController();
    setIsLoading(true);
    setError('');

    fetch(`${API_BASE_URL}/api/courses`, {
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
        return (await r.json()) as ApiCourseRow[];
      })
      .then((rows) => setCourses(rows.map(apiCourseToUi)))
      .catch((e: any) => {
        if (e?.name === 'AbortError') return;
        setError(e?.message || 'Erreur');
      })
      .finally(() => setIsLoading(false));

    return () => controller.abort();
  }, [state.token]);

  const activeCourses = useMemo(() => {
    const active = courses.filter((c) => !c.isArchived);
    if (!searchQuery.trim()) return active;
    const query = searchQuery.toLowerCase();
    return active.filter((c) => 
      c.code.toLowerCase().includes(query) ||
      c.name.toLowerCase().includes(query) ||
      (c.program && c.program.toLowerCase().includes(query)) ||
      (c.studyLevel && c.studyLevel.toLowerCase().includes(query))
    );
  }, [courses, searchQuery]);

  const archivedCourses = useMemo(() => {
    const archived = courses.filter((c) => c.isArchived);
    if (!searchQuery.trim()) return archived;
    const query = searchQuery.toLowerCase();
    return archived.filter((c) => 
      c.code.toLowerCase().includes(query) ||
      c.name.toLowerCase().includes(query) ||
      (c.program && c.program.toLowerCase().includes(query)) ||
      (c.studyLevel && c.studyLevel.toLowerCase().includes(query))
    );
  }, [courses, searchQuery]);

  const startCreate = () => {
    setError('');
    setEditingCourseId(null);
    setForm({
      name: '',
      code: '',
      duration: 180,
      program: '',
      studyLevel: '',
      requiredRoomType: 'classe',
    });
  };

  const startEdit = (c: Course) => {
    setError('');
    setEditingCourseId(c.id);
    setForm({
      name: c.name,
      code: c.code,
      duration: c.duration,
      program: c.program ?? '',
      studyLevel: c.studyLevel ?? '',
      requiredRoomType: c.requiredRoomType,
    });
  };

  const refetch = async () => {
    if (!state.token) return;
    setIsLoading(true);
    setError('');
    try {
      const r = await fetch(`${API_BASE_URL}/api/courses`, {
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });
      if (!r.ok) {
        const msg = (await r.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur chargement (${r.status})`);
      }
      const rows = (await r.json()) as ApiCourseRow[];
      setCourses(rows.map(apiCourseToUi));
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
    if (!form.name.trim()) {
      setError('Le nom du cours est requis');
      return;
    }
    if (!form.code.trim()) {
      setError('Le code du cours est requis');
      return;
    }
    if (form.code.length < 3) {
      setError('Le code doit contenir au moins 3 caractères');
      return;
    }
    if (form.duration < 90 || form.duration > 180) {
      setError('La durée doit être entre 90 et 180 minutes');
      return;
    }
    if (form.program && form.program.length < 2) {
      setError('Le programme doit contenir au moins 2 caractères');
      return;
    }
    if (form.studyLevel && form.studyLevel.length < 2) {
      setError("La session doit contenir au moins 2 caractères");
      return;
    }
    
    try {
      if (!state.token) throw new Error('Non authentifié');

      const url = editingCourseId
        ? `${API_BASE_URL}/api/courses/${editingCourseId}`
        : `${API_BASE_URL}/api/courses`;
      const method = editingCourseId ? 'PUT' : 'POST';

      const r = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
        body: JSON.stringify({
          name: form.name,
          code: form.code,
          duration: Number(form.duration),
          program: form.program,
          studyLevel: form.studyLevel,
          requiredRoomType: form.requiredRoomType,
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

  const onArchive = async (courseId: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/courses/${courseId}/archive`, {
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

  const onUnarchive = async (courseId: string) => {
    setError('');
    try {
      if (!state.token) throw new Error('Non authentifié');

      const r = await fetch(`${API_BASE_URL}/api/courses/${courseId}/unarchive`, {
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
        <h1 className="text-2xl font-bold text-gray-900">Cours</h1>
        <p className="text-gray-600">Gestion des cours</p>
      </div>

      <div className="panel p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{editingCourseId ? 'Modifier un cours' : 'Créer un cours'}</h2>
        {error && <div className="mb-4 bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-center">
          <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>}
        {isLoading && <div className="mb-4 text-sm text-gray-600">Chargement...</div>}
        <form className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={onCreate}>
          <div>
            <label htmlFor="course-name" className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              id="course-name"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} 
              required 
              minLength={2}
              maxLength={100}
              placeholder="Nom du cours"
            />
          </div>
          <div>
            <label htmlFor="course-code" className="block text-sm font-medium text-gray-700 mb-1">Code (unique)</label>
            <input
              id="course-code"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} 
              required 
              minLength={3}
              maxLength={20}
              placeholder="Ex: MATH101"
              pattern="[A-Z0-9]+"
            />
          </div>
          <div>
            <label htmlFor="course-duration" className="block text-sm font-medium text-gray-700 mb-1">Durée (min)</label>
            <select
              id="course-duration"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })} 
              required 
            >
              <option value={90}>90 minutes</option>
              <option value={105}>105 minutes</option>
              <option value={120}>120 minutes</option>
              <option value={135}>135 minutes</option>
              <option value={150}>150 minutes</option>
              <option value={165}>165 minutes</option>
              <option value={180}>180 minutes</option>
            </select>
          </div>
          <div>
            <label htmlFor="course-program" className="block text-sm font-medium text-gray-700 mb-1">Programme</label>
            <input
              id="course-program"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.program}
              onChange={(e) => setForm({ ...form, program: e.target.value })} 
              maxLength={100}
              placeholder="Ex: Licence Informatique"
            />
          </div>
          <div>
            <label htmlFor="course-study-level" className="block text-sm font-medium text-gray-700 mb-1">Session</label>
            <select
              id="course-study-level"
              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
              value={form.studyLevel}
              onChange={(e) => setForm({ ...form, studyLevel: e.target.value })}
            >
              <option value="">Sélectionner une session</option>
              {VALID_SESSIONS.map(session => (
                <option key={session} value={session}>{session}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="course-required-room-type" className="block text-sm font-medium text-gray-700 mb-1">Type de salle requis</label>
            <select id="course-required-room-type" className="w-full border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm" value={form.requiredRoomType} onChange={(e) => setForm({ ...form, requiredRoomType: e.target.value })}>
              <option value="classe">Classe</option>
              <option value="labo">Labo</option>
            </select>
          </div>
          <div className="md:col-span-2 flex justify-end mt-4">
            <div className="flex items-center gap-3">
              <button className="btn-primary" type="submit">{editingCourseId ? 'Enregistrer' : 'Créer'}</button>
              {editingCourseId && (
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
            placeholder="Rechercher un cours (code, nom, programme, session)..."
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
            {activeCourses.length + archivedCourses.length} résultat(s) trouvé(s)
          </p>
        )}
      </div>

      <div className="panel p-6 mb-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Cours actifs</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Code</th>
                <th className="py-2">Nom</th>
                <th className="py-2">Durée</th>
                <th className="py-2">Type salle</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {activeCourses.map((c) => (
                <tr key={c.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2 font-medium text-gray-900">{c.code}</td>
                  <td className="py-2 text-gray-700">{c.name}</td>
                  <td className="py-2 text-gray-600">{c.duration} min</td>
                  <td className="py-2">
                    <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700 capitalize">
                      {c.requiredRoomType}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        type="button"
                        onClick={() => startEdit(c)}
                      >
                        Modifier
                      </button>
                      <button
                        className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                        type="button"
                        onClick={() => onArchive(c.id)}
                      >
                        Archiver
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {activeCourses.length === 0 && (
                <tr><td className="py-3 text-gray-500 text-center" colSpan={5}>Aucun cours.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Cours archivés</h2>
        {archivedCourses.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun cours archivé.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2">Code</th>
                  <th className="py-2">Nom</th>
                  <th className="py-2">Archivé</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {archivedCourses.map((c) => (
                  <tr key={c.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 font-medium text-gray-900">{c.code}</td>
                    <td className="py-2 text-gray-700">{c.name}</td>
                    <td className="py-2 text-xs text-gray-500">{c.archivedAt ? new Date(c.archivedAt).toLocaleString() : ''}</td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        onClick={() => onUnarchive(c.id)}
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
