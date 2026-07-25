import { Planning } from '../types';
import { planningsService } from '../services/planningsService';
import { Salle } from './Salle';

export class Planification {
  private salle = new Salle();

  creerSeance(input: { courseId: string; roomId: string; date: string; startTime: string; endTime: string }): Planning {
    const dispo = this.salle.verifierDisponibilite(input.roomId);
    if (!dispo.disponible) throw new Error(dispo.raison || 'Salle indisponible');
    const conflit = this.salle.verifierConflitSalle({
      roomId: input.roomId,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
    });
    if (conflit.conflit) throw new Error(conflit.raison || 'Conflit');
    return planningsService.create(input);
  }

  genererHoraire(input: { courseId: string; roomId: string; date: string; startTime: string; endTime: string }): Planning {
    return this.creerSeance(input);
  }

  enregistrerHoraire(input: { courseId: string; roomId: string; date: string; startTime: string; endTime: string }): Planning {
    return this.creerSeance(input);
  }

  modifierSeance(
    planningId: string,
    patch: {
      courseId?: string;
      roomId?: string;
      date?: string;
      startTime?: string;
      endTime?: string;
      status?: Planning['status'];
    }
  ): Planning {
    if (patch.roomId || patch.date || patch.startTime || patch.endTime) {
      const nextRoomId = patch.roomId || '';
      const nextDate = patch.date || '';
      const nextStart = patch.startTime || '';
      const nextEnd = patch.endTime || '';
      if (nextRoomId) {
        const dispo = this.salle.verifierDisponibilite(nextRoomId);
        if (!dispo.disponible) throw new Error(dispo.raison || 'Salle indisponible');
      }
      if (nextRoomId && nextDate && nextStart && nextEnd) {
        const conflit = this.salle.verifierConflitSalle({
          roomId: nextRoomId,
          date: nextDate,
          startTime: nextStart,
          endTime: nextEnd,
          ignorePlanningId: planningId,
        });
        if (conflit.conflit) throw new Error(conflit.raison || 'Conflit');
      }
    }
    return planningsService.update(planningId, patch);
  }

  updateSeance(
    planningId: string,
    patch: {
      courseId?: string;
      roomId?: string;
      date?: string;
      startTime?: string;
      endTime?: string;
      status?: Planning['status'];
    }
  ): Planning {
    return this.modifierSeance(planningId, patch);
  }

  updateStatut(planningId: string, status: Planning['status']): Planning {
    if (status === 'cancelled') {
      return planningsService.cancel(planningId);
    }
    return planningsService.update(planningId, { status });
  }

  annulerSeance(planningId: string): Planning {
    return this.updateStatut(planningId, 'cancelled');
  }

  supprimerSeance(planningId: string): void {
    planningsService.remove(planningId);
  }
}
