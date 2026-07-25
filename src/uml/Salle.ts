import { Room } from '../types';
import { roomsService } from '../services/roomsService';
import { dataStore } from '../services/dataStore';
import { overlaps } from '../services/timeUtils';

export class Salle {
  verifierDisponibilite(roomId: string): { disponible: boolean; raison?: string } {
    if (!roomId) return { disponible: false, raison: 'Salle introuvable' };
    const room = dataStore.rooms.list().find((r) => r.id === roomId);
    if (!room) return { disponible: false, raison: 'Salle introuvable' };
    if (room.isArchived) return { disponible: false, raison: 'Salle archivée' };
    return { disponible: true };
  }

  verifierConflitSalle(input: {
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    ignorePlanningId?: string;
  }): { conflit: boolean; raison?: string } {
    const { roomId, date, startTime, endTime, ignorePlanningId } = input;
    if (!roomId) return { conflit: true, raison: 'Salle introuvable' };
    if (!date) return { conflit: true, raison: 'Date obligatoire' };

    const plannings = dataStore.plannings.list();
    const conflict = plannings.find((p) => {
      if (ignorePlanningId && p.id === ignorePlanningId) return false;
      if (p.status === 'cancelled') return false;
      if (p.roomId !== roomId) return false;
      if (p.date !== date) return false;
      return overlaps(startTime, endTime, p.startTime, p.endTime);
    });

    if (conflict) return { conflit: true, raison: 'Conflit de salle : créneau déjà occupé' };
    return { conflit: false };
  }

  creerSalle(input: Omit<Room, 'id'>): Room {
    return roomsService.create(input);
  }

  modifierSalle(roomId: string, patch: Partial<Omit<Room, 'id'>>): Room {
    return roomsService.update(roomId, patch);
  }

  archiverSalle(roomId: string, archivedBy: string): Room {
    return roomsService.archive(roomId, archivedBy);
  }

  supprimerSalle(roomId: string): void {
    roomsService.remove(roomId);
  }

  listerSalles(): Room[] {
    return roomsService.listAll();
  }
}
