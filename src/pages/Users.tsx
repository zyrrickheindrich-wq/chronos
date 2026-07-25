import React, { useEffect, useMemo, useState } from 'react';
import { User } from '../services/usersApiService';
import { usersService } from '../services/usersApiService';
import { useAuth } from '../contexts/AuthContext';

export function Users() {
  const { state } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState('');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [form, setForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'ra' as User['role'],
  });

  const refresh = async () => {
    try {
      const usersData = await usersService.getUsers();
      setUsers(usersData);
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du chargement des utilisateurs');
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const editingUser = useMemo(() => {
    if (!editingUserId) return null;
    return users.find((u) => u.id === editingUserId) || null;
  }, [editingUserId, users]);

  const activeUsers = useMemo(() => users.filter((u) => !u.isArchived), [users]);
  const archivedUsers = useMemo(() => users.filter((u) => u.isArchived), [users]);

  const startCreate = () => {
    setError('');
    setEditingUserId(null);
    setForm({ email: '', password: '', firstName: '', lastName: '', role: 'ra' });
  };

  const startEdit = (u: User) => {
    setError('');
    setEditingUserId(u.id);
    setForm({
      email: u.email,
      password: '',
      firstName: u.firstName ?? '',
      lastName: u.lastName ?? '',
      role: u.role,
    });
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation des champs
    if (!form.email.trim()) {
      setError('L\'email est requis');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('L\'email n\'est pas valide');
      return;
    }
    if (!form.firstName.trim()) {
      setError('Le prénom est requis');
      return;
    }
    if (form.firstName.trim().length < 2) {
      setError('Le prénom doit contenir au moins 2 caractères');
      return;
    }
    if (!form.lastName.trim()) {
      setError('Le nom est requis');
      return;
    }
    if (form.lastName.trim().length < 2) {
      setError('Le nom doit contenir au moins 2 caractères');
      return;
    }
    if (!editingUserId && !form.password.trim()) {
      setError('Le mot de passe est requis pour la création');
      return;
    }
    if (!editingUserId && form.password.trim().length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    
    try {
      if (editingUserId) {
        await usersService.updateUser(editingUserId, {
          email: form.email,
          firstName: form.firstName,
          lastName: form.lastName,
          role: form.role,
        });
      } else {
        await usersService.createUser({
          email: form.email,
          password: form.password,
          firstName: form.firstName,
          lastName: form.lastName,
          role: form.role,
        });
      }
      refresh();
      startCreate();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onArchive = async (userId: string) => {
    setError('');
    try {
      await usersService.archiveUser(userId);
      if (editingUserId === userId) startCreate();
      refresh();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onUnarchive = async (userId: string) => {
    setError('');
    try {
      await usersService.unarchiveUser(userId);
      refresh();
      if (editingUserId === userId) startCreate();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Utilisateurs</h1>
        <p className="text-gray-600">Gestion des utilisateurs (Admin uniquement).</p>
      </div>

      <div className="panel p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{editingUser ? 'Modifier un utilisateur' : 'Créer un utilisateur'}</h2>
            <div className="text-sm text-gray-500">Mot de passe de démo: <span className="font-medium text-green-600">password</span></div>
          </div>
        </div>

        {error && <div className="mb-4 bg-red-50/80 backdrop-blur-sm border border-red-200 text-red-600 px-4 py-3 rounded-lg flex items-center">
          <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </div>}

        <form className="mt-6 space-y-6" onSubmit={onSubmit}>
          {/* Ligne 1: Rôle / Utilisateur */}
          <div className="form-grid">
            <div>
              <label className="form-label" htmlFor="user-role">Rôle</label>
              <select
                id="user-role"
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as User['role'] }))}
              >
                <option value="ra">RA</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {/* Ligne 2: Email / Prénom */}
          <div className="form-grid">
            <div>
              <label className="form-label" htmlFor="user-email">Email</label>
              <input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                required
                maxLength={100}
                placeholder="Ex: jean.dupont@email.com"
              />
            </div>
            <div>
              <label className="form-label" htmlFor="user-first-name">Prénom</label>
              <input
                id="user-first-name"
                value={form.firstName}
                onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
                required
                minLength={2}
                maxLength={50}
                placeholder="Ex: Jean"
              />
            </div>
          </div>

          {/* Ligne 3: Mot de passe / Nom */}
          <div className="form-grid">
            <div>
              <label className="form-label" htmlFor="user-password">
                Mot de passe {editingUser && <span className="text-gray-500 text-sm">(laisser vide pour ne pas changer)</span>}
              </label>
              <input
                id="user-password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                required={!editingUserId}
                minLength={6}
                maxLength={100}
                placeholder={editingUser ? "Nouveau mot de passe" : "Ex: password123"}
              />
            </div>
            <div>
              <label className="form-label" htmlFor="user-last-name">Nom</label>
              <input
                id="user-last-name"
                value={form.lastName}
                onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
                required
                minLength={2}
                maxLength={50}
                placeholder="Ex: Dupont"
              />
            </div>
          </div>

          {/* Ligne 4: Boutons */}
          <div className="flex justify-end gap-3">
            <button type="submit" className="btn-primary">
              {editingUser ? 'Mettre à jour' : 'Créer'}
            </button>
            {editingUser && (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => onArchive(editingUser.id)}
                >
                  Archiver
                </button>
              </>
            )}
          </div>
        </form>
      </div>

      <div className="panel p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Utilisateurs actifs</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Utilisateur</th>
                <th className="py-2">Nom</th>
                <th className="py-2">Email</th>
                <th className="py-2">Rôle</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {activeUsers.map((u) => (
                <tr key={u.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                  <td className="py-2 font-medium text-gray-900">{u.email}</td>
                  <td className="py-2 text-gray-700">{u.firstName ?? ''} {u.lastName ?? ''}</td>
                  <td className="py-2 text-gray-600">{u.email}</td>
                  <td className="py-2">
                    <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      u.role === 'admin' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        onClick={() => startEdit(u)}
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                        onClick={() => onArchive(u.id)}
                      >
                        Archiver
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {activeUsers.length === 0 && (
                <tr>
                  <td className="py-3 text-gray-500 text-center" colSpan={5}>Aucun utilisateur.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel p-6 mt-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Utilisateurs archivés</h2>
        {archivedUsers.length === 0 ? (
          <p className="text-sm text-gray-500">Aucun utilisateur archivé.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-gray-600">
                  <th className="py-2">Utilisateur</th>
                  <th className="py-2">Nom</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Rôle</th>
                  <th className="py-2">Archivé</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {archivedUsers.map((u) => (
                  <tr key={u.id} className="border-t border-gray-100 hover:bg-slate-50/50 transition-colors">
                    <td className="py-2 font-medium text-gray-900">{u.email}</td>
                    <td className="py-2 text-gray-700">{u.firstName ?? ''} {u.lastName ?? ''}</td>
                    <td className="py-2 text-gray-600">{u.email}</td>
                    <td className="py-2">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        u.role === 'admin' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2 text-xs text-gray-500">
                      {u.archivedAt ? new Date(u.archivedAt).toLocaleString() : ''}
                    </td>
                    <td className="py-2 text-right">
                      <button
                        type="button"
                        className="px-3 py-1 text-xs bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
                        onClick={() => onUnarchive(u.id)}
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
