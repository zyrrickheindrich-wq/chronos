import { Course, Room, Professor, Planning, ProfessorAssignment, User } from '../types';

type StoreKey = 'courses' | 'rooms' | 'professors' | 'plannings' | 'assignments' | 'users';

function readJson<T>(key: StoreKey, fallback: T): T {
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: StoreKey, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

function genId(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`;
}

function ensureSeeded() {
  const courses = readJson<Course[]>('courses', []);
  const rooms = readJson<Room[]>('rooms', []);
  const professors = readJson<Professor[]>('professors', []);
  const plannings = readJson<Planning[]>('plannings', []);
  const assignments = readJson<ProfessorAssignment[]>('assignments', []);
  const users = readJson<User[]>('users', []);

  if (courses.length === 0) {
    writeJson<Course[]>('courses', [
      {
        id: genId('course'),
        name: 'Programmation Web',
        code: 'WEB101',
        duration: 120,
        program: 'Informatique',
        studyLevel: '1',
        requiredRoomType: 'classe',
        isArchived: false,
      },
      {
        id: genId('course'),
        name: 'Réseaux',
        code: 'NET201',
        duration: 180,
        program: 'Informatique',
        studyLevel: '2',
        requiredRoomType: 'labo',
        isArchived: false,
      },
    ]);
  }

  if (rooms.length === 0) {
    writeJson<Room[]>('rooms', [
      { id: genId('room'), name: 'A-101', type: 'classe', capacity: 30, isArchived: false },
      { id: genId('room'), name: 'LAB-2', type: 'labo', capacity: 24, isArchived: false },
    ]);
  }

  if (professors.length === 0) {
    writeJson<Professor[]>('professors', [
      {
        id: genId('prof'),
        firstName: 'Nadia',
        lastName: 'Bouchard',
        email: 'nadia.bouchard@lacite.ca',
        specialty: 'Informatique',
        availability: [
          { dayOfWeek: 1, startTime: '08:00', endTime: '17:00' },
          { dayOfWeek: 2, startTime: '08:00', endTime: '17:00' },
          { dayOfWeek: 3, startTime: '08:00', endTime: '17:00' },
          { dayOfWeek: 4, startTime: '08:00', endTime: '17:00' },
          { dayOfWeek: 5, startTime: '08:00', endTime: '12:00' },
        ],
        isArchived: false,
      },
    ]);
  }

  if (plannings.length === 0) {
    writeJson<Planning[]>('plannings', []);
  }

  if (assignments.length === 0) {
    writeJson<ProfessorAssignment[]>('assignments', []);
  }

  if (users.length === 0) {
    writeJson<User[]>('users', [
      {
        id: '1',
        email: 'admin@collegecite.ca',
        role: 'admin',
        firstName: 'Admin',
        lastName: 'Système',
        createdAt: '2024-01-01T00:00:00Z',
        isArchived: false,
      },
      {
        id: '2',
        email: 'prof@collegecite.ca',
        role: 'ra',
        firstName: 'Jean',
        lastName: 'Professeur',
        createdAt: '2024-01-15T00:00:00Z',
        isArchived: false,
      },
      {
        id: '3',
        email: 'demo@collegecite.ca',
        role: 'ra',
        firstName: 'Demo',
        lastName: 'User',
        createdAt: '2024-02-01T00:00:00Z',
        isArchived: false,
      },
    ]);
  }
}

export const dataStore = {
  genId,
  ensureSeeded,
  courses: {
    list(): Course[] {
      ensureSeeded();
      return readJson<Course[]>('courses', []);
    },
    save(items: Course[]) {
      writeJson('courses', items);
    },
  },
  rooms: {
    list(): Room[] {
      ensureSeeded();
      return readJson<Room[]>('rooms', []);
    },
    save(items: Room[]) {
      writeJson('rooms', items);
    },
  },
  professors: {
    list(): Professor[] {
      ensureSeeded();
      return readJson<Professor[]>('professors', []);
    },
    save(items: Professor[]) {
      writeJson('professors', items);
    },
  },
  plannings: {
    list(): Planning[] {
      ensureSeeded();
      return readJson<Planning[]>('plannings', []);
    },
    save(items: Planning[]) {
      writeJson('plannings', items);
    },
  },
  assignments: {
    list(): ProfessorAssignment[] {
      ensureSeeded();
      return readJson<ProfessorAssignment[]>('assignments', []);
    },
    save(items: ProfessorAssignment[]) {
      writeJson('assignments', items);
    },
  },
  users: {
    list(): User[] {
      ensureSeeded();
      return readJson<User[]>('users', []);
    },
    save(items: User[]) {
      writeJson('users', items);
    },
  },
};
