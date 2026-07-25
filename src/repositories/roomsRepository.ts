import { Room } from '../types';
import { dataStore } from '../services/dataStore';

export class RoomsRepositoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RoomsRepositoryError';
  }
}

export const roomsRepository = {
  list(): Room[] {
    return dataStore.rooms.list();
  },

  insert(room: Room): Room {
    const rooms = dataStore.rooms.list();
    dataStore.rooms.save([...rooms, room]);
    return room;
  },

  update(room: Room): Room {
    const rooms = dataStore.rooms.list();
    const idx = rooms.findIndex((r) => r.id === room.id);
    if (idx === -1) throw new RoomsRepositoryError('Salle introuvable');
    const next = [...rooms];
    next[idx] = room;
    dataStore.rooms.save(next);
    return room;
  },

  archive(roomId: string, archivedBy: string): Room {
    const rooms = dataStore.rooms.list();
    const idx = rooms.findIndex((r) => r.id === roomId);
    if (idx === -1) throw new RoomsRepositoryError('Salle introuvable');
    const current = rooms[idx];
    const nextRoom: Room = {
      ...current,
      isArchived: true,
      archivedAt: new Date().toISOString(),
      archivedBy,
    };
    const next = [...rooms];
    next[idx] = nextRoom;
    dataStore.rooms.save(next);
    return nextRoom;
  },

  remove(roomId: string): void {
    const rooms = dataStore.rooms.list();
    dataStore.rooms.save(rooms.filter((r) => r.id !== roomId));
  },
};
