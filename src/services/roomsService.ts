import { Room } from '../types';
import { dataStore } from './dataStore';
import { roomsRepository } from '../repositories/roomsRepository';

export class RoomsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoomsError';
  }
}

export const roomsService = {
  list(): Room[] {
    return roomsRepository
      .list()
      .filter((r) => !r.isArchived)
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  listAll(): Room[] {
    return roomsRepository.list().sort((a, b) => a.name.localeCompare(b.name));
  },

  create(input: Omit<Room, 'id'>): Room {
    const rooms = roomsRepository.list();
    const name = input.name.trim();

    if (!name) throw new RoomsError('Nom obligatoire');
    if (rooms.some((r) => r.name.toLowerCase() === name.toLowerCase())) {
      throw new RoomsError('Nom déjà utilisé');
    }
    if (input.capacity <= 0) throw new RoomsError('Capacité invalide');
    if (!input.type.trim()) throw new RoomsError('Type obligatoire');

    const room: Room = {
      id: dataStore.genId('room'),
      name,
      type: input.type.trim(),
      capacity: input.capacity,
      equipment: input.equipment,
      isArchived: false,
    };

    return roomsRepository.insert(room);
  },

  update(roomId: string, patch: Partial<Omit<Room, 'id'>>): Room {
    if (!roomId) throw new RoomsError('Salle introuvable');
    const rooms = roomsRepository.list();
    const current = rooms.find((r) => r.id === roomId);
    if (!current) throw new RoomsError('Salle introuvable');
    if (current.isArchived) throw new RoomsError('Salle archivée');

    const next: Room = {
      ...current,
      name: patch.name !== undefined ? patch.name.trim() : current.name,
      type: patch.type !== undefined ? patch.type.trim() : current.type,
      capacity: patch.capacity !== undefined ? Number(patch.capacity) : current.capacity,
      equipment: patch.equipment !== undefined ? patch.equipment : current.equipment,
    };

    if (!next.name) throw new RoomsError('Nom obligatoire');
    if (rooms.some((r) => r.id !== roomId && r.name.toLowerCase() === next.name.toLowerCase())) {
      throw new RoomsError('Nom déjà utilisé');
    }
    if (next.capacity <= 0) throw new RoomsError('Capacité invalide');
    if (!next.type.trim()) throw new RoomsError('Type obligatoire');

    return roomsRepository.update(next);
  },

  archive(roomId: string, archivedBy: string): Room {
    if (!roomId) throw new RoomsError('Salle introuvable');
    return roomsRepository.archive(roomId, archivedBy || 'system');
  },

  remove(roomId: string): void {
    const plannings = dataStore.plannings.list();
    const today = new Date().toISOString().slice(0, 10);
    const usedInFuture = plannings.some((p) => p.roomId === roomId && p.date >= today && p.status !== 'cancelled');
    if (usedInFuture) {
      throw new RoomsError('Suppression impossible : salle utilisée dans une planification future');
    }

    roomsRepository.remove(roomId);
  },
};
