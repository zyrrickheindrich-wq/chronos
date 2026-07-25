import { User } from '../types';
import { dataStore } from './dataStore';

export class UsersError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UsersError';
  }
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export const usersService = {
  list(): User[] {
    return dataStore.users
      .list()
      .filter((u) => !u.isArchived)
      .sort((a, b) => {
        const e = a.email.localeCompare(b.email);
        if (e !== 0) return e;
        return a.createdAt.localeCompare(b.createdAt);
      });
  },

  listAll(): User[] {
    return dataStore.users.list().sort((a, b) => {
      const e = a.email.localeCompare(b.email);
      if (e !== 0) return e;
      return a.createdAt.localeCompare(b.createdAt);
    });
  },

  getByEmail(email: string): User | undefined {
    const e = normalizeEmail(email);
    if (!e) return undefined;
    return dataStore.users.list().find((x) => x.email.toLowerCase() === e);
  },

  create(input: Omit<User, 'id' | 'createdAt'>): User {
    const users = dataStore.users.list();

    const email = normalizeEmail(input.email);
    if (!email) throw new UsersError('Email obligatoire');
    if (users.some((u) => u.email.toLowerCase() === email)) {
      throw new UsersError('Email déjà utilisé');
    }

    const firstName = (input.firstName ?? '').trim();
    const lastName = (input.lastName ?? '').trim();
    if (!firstName || !lastName) throw new UsersError('Nom/prénom obligatoires');

    const user: User = {
      id: dataStore.genId('user'),
      email,
      role: input.role,
      firstName,
      lastName,
      createdAt: new Date().toISOString(),
    };

    dataStore.users.save([...users, user]);
    return user;
  },

  update(userId: string, patch: Partial<Omit<User, 'id' | 'createdAt'>>): User {
    const users = dataStore.users.list();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new UsersError('Utilisateur introuvable');

    const current = users[idx];

    const nextEmail = patch.email !== undefined ? normalizeEmail(patch.email) : current.email;
    if (!nextEmail) throw new UsersError('Email obligatoire');
    if (users.some((u) => u.id !== userId && u.email.toLowerCase() === nextEmail)) {
      throw new UsersError('Email déjà utilisé');
    }

    const updated: User = {
      ...current,
      email: nextEmail,
      firstName:
        patch.firstName !== undefined ? (patch.firstName ?? '').trim() : (current.firstName ?? ''),
      lastName:
        patch.lastName !== undefined ? (patch.lastName ?? '').trim() : (current.lastName ?? ''),
      role: patch.role !== undefined ? patch.role : current.role,
    };

    const next = [...users];
    next[idx] = updated;
    dataStore.users.save(next);
    return updated;
  },

  archive(userId: string, archivedBy: string): User {
    const users = dataStore.users.list();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new UsersError('Utilisateur introuvable');
    const current = users[idx];
    if (current.isArchived) return current;

    const updated: User = {
      ...current,
      isArchived: true,
      archivedAt: new Date().toISOString(),
      archivedBy: archivedBy || 'system',
    };

    const next = [...users];
    next[idx] = updated;
    dataStore.users.save(next);
    return updated;
  },

  remove(userId: string): void {
    const users = dataStore.users.list();
    if (!users.some((u) => u.id === userId)) throw new UsersError('Utilisateur introuvable');
    dataStore.users.save(users.filter((u) => u.id !== userId));
  },
};
