import api from '../utils/api';

export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'admin' | 'ra';
  createdAt: string;
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
}

type ApiUserRow = {
  id: string | number;
  email: string;
  role: 'admin' | 'ra';
  first_name?: string;
  last_name?: string;
  created_at: string;
  is_archived?: boolean;
  archived_at?: string | null;
  archived_by?: string | number | null;
};

function mapUser(row: ApiUserRow): User {
  return {
    id: String(row.id),
    email: row.email,
    role: row.role,
    firstName: row.first_name,
    lastName: row.last_name,
    createdAt: row.created_at,
    isArchived: row.is_archived,
    archivedAt: row.archived_at ?? undefined,
    archivedBy: row.archived_by !== null && row.archived_by !== undefined ? String(row.archived_by) : undefined,
  };
}

export interface CreateUserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'ra';
}

export interface UpdateUserData {
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'ra';
}

class UsersService {
  async getUsers(): Promise<User[]> {
    const response = await api.get('/users');
    return (response.data as ApiUserRow[]).map(mapUser);
  }

  async createUser(userData: CreateUserData): Promise<User> {
    const response = await api.post('/users', userData);
    return mapUser(response.data as ApiUserRow);
  }

  async updateUser(id: string, userData: UpdateUserData): Promise<User> {
    const response = await api.put(`/users/${id}`, userData);
    return mapUser(response.data as ApiUserRow);
  }

  async updatePassword(id: string, password: string): Promise<void> {
    await api.patch(`/users/${id}/password`, { password });
  }

  async archiveUser(id: string): Promise<User> {
    const response = await api.patch(`/users/${id}/archive`);
    return mapUser(response.data as ApiUserRow);
  }

  async unarchiveUser(id: string): Promise<User> {
    const response = await api.patch(`/users/${id}/unarchive`);
    return mapUser(response.data as ApiUserRow);
  }
}

export const usersService = new UsersService();
