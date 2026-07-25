import { Planning } from '../types';
import { dataStore } from './dataStore';
import { isValidTimeRange, overlaps } from './timeUtils';

export class PlanningsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PlanningsError';
  }
}

export const planningsService = {
  list(): Planning[] {
    return dataStore.plannings.list().sort((a, b) => {
      const c = a.date.localeCompare(b.date);
      if (c !== 0) return c;
      return a.startTime.localeCompare(b.startTime);
    });
  },

  create(input: {
    courseId: string;
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
  }): Planning {
    if (!input.courseId) throw new PlanningsError('Cours obligatoire');
    if (!input.roomId) throw new PlanningsError('Salle obligatoire');
    if (!input.date) throw new PlanningsError('Date obligatoire');
    if (!isValidTimeRange(input.startTime, input.endTime)) throw new PlanningsError('Plage horaire invalide');

    const course = dataStore.courses.list().find((c) => c.id === input.courseId);
    if (!course) throw new PlanningsError('Cours introuvable');
    if (course.isArchived) throw new PlanningsError('Cours archivé : planification impossible');

    const room = dataStore.rooms.list().find((r) => r.id === input.roomId);
    if (!room) throw new PlanningsError('Salle introuvable');

    if (course.requiredRoomType && room.type !== course.requiredRoomType) {
      throw new PlanningsError('Salle incompatible avec le type de cours');
    }

    const plannings = dataStore.plannings.list();
    const conflict = plannings.find(
      (p) =>
        p.status !== 'cancelled' &&
        p.roomId === input.roomId &&
        p.date === input.date &&
        overlaps(input.startTime, input.endTime, p.startTime, p.endTime)
    );

    if (conflict) {
      throw new PlanningsError('Conflit de salle : créneau déjà occupé');
    }

    const now = new Date().toISOString();
    const planning: Planning = {
      id: dataStore.genId('plan'),
      courseId: input.courseId,
      roomId: input.roomId,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
      status: 'planned',
      createdAt: now,
      updatedAt: now,
    };

    dataStore.plannings.save([...plannings, planning]);
    return planning;
  },

  update(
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
    if (!planningId) throw new PlanningsError('Planification introuvable');

    const plannings = dataStore.plannings.list();
    const idx = plannings.findIndex((p) => p.id === planningId);
    if (idx === -1) throw new PlanningsError('Planification introuvable');

    const current = plannings[idx];
    if (current.status === 'cancelled') throw new PlanningsError('Planification annulée');

    const next: Planning = {
      ...current,
      courseId: patch.courseId ?? current.courseId,
      roomId: patch.roomId ?? current.roomId,
      date: patch.date ?? current.date,
      startTime: patch.startTime ?? current.startTime,
      endTime: patch.endTime ?? current.endTime,
      status: patch.status ?? current.status,
      updatedAt: new Date().toISOString(),
    };

    if (!next.courseId) throw new PlanningsError('Cours obligatoire');
    if (!next.roomId) throw new PlanningsError('Salle obligatoire');
    if (!next.date) throw new PlanningsError('Date obligatoire');
    if (!isValidTimeRange(next.startTime, next.endTime)) throw new PlanningsError('Plage horaire invalide');

    const course = dataStore.courses.list().find((c) => c.id === next.courseId);
    if (!course) throw new PlanningsError('Cours introuvable');
    if (course.isArchived) throw new PlanningsError('Cours archivé : planification impossible');

    const room = dataStore.rooms.list().find((r) => r.id === next.roomId);
    if (!room) throw new PlanningsError('Salle introuvable');

    if (course.requiredRoomType && room.type !== course.requiredRoomType) {
      throw new PlanningsError('Salle incompatible avec le type de cours');
    }

    const conflict = plannings.find(
      (p) =>
        p.id !== planningId &&
        p.status !== 'cancelled' &&
        p.roomId === next.roomId &&
        p.date === next.date &&
        overlaps(next.startTime, next.endTime, p.startTime, p.endTime)
    );
    if (conflict) throw new PlanningsError('Conflit de salle : créneau déjà occupé');

    const updated = [...plannings];
    updated[idx] = next;
    dataStore.plannings.save(updated);
    return next;
  },

  cancel(planningId: string): Planning {
    const plannings = dataStore.plannings.list();
    const idx = plannings.findIndex((p) => p.id === planningId);
    if (idx === -1) throw new PlanningsError('Planification introuvable');

    const current = plannings[idx];
    if (current.status === 'cancelled') return current;

    const next: Planning = {
      ...current,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    };

    const updated = [...plannings];
    updated[idx] = next;
    dataStore.plannings.save(updated);

    const assignments = dataStore.assignments.list();
    if (assignments.some((a) => a.planningId === planningId)) {
      dataStore.assignments.save(assignments.filter((a) => a.planningId !== planningId));
    }

    return next;
  },

  remove(planningId: string): void {
    const plannings = dataStore.plannings.list();
    const current = plannings.find((p) => p.id === planningId);
    if (!current) throw new PlanningsError('Planification introuvable');

    const today = new Date().toISOString().slice(0, 10);
    if (current.status !== 'cancelled' && current.date >= today) {
      throw new PlanningsError('Suppression impossible : annulez la planification avant de la supprimer');
    }

    dataStore.plannings.save(plannings.filter((p) => p.id !== planningId));

    const assignments = dataStore.assignments.list();
    if (assignments.some((a) => a.planningId === planningId)) {
      dataStore.assignments.save(assignments.filter((a) => a.planningId !== planningId));
    }
  },
};
