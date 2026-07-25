import { CalendarEvent, CalendarFilters, Planning } from '../types';
import { dataStore } from './dataStore';

function isoDateTime(date: string, time: string) {
  return `${date}T${time}:00`;
}

export const calendarService = {
  listEvents(filters: CalendarFilters = {}): CalendarEvent[] {
    const plannings = dataStore.plannings.list().filter((p) => p.status !== 'cancelled');
    const courses = dataStore.courses.list();
    const rooms = dataStore.rooms.list();
    const professors = dataStore.professors.list();
    const assignments = dataStore.assignments.list();

    const courseById = new Map(courses.map((c) => [c.id, c] as const));
    const roomById = new Map(rooms.map((r) => [r.id, r] as const));
    const profById = new Map(professors.map((p) => [p.id, p] as const));
    const assignmentByPlanningId = new Map(assignments.map((a) => [a.planningId, a] as const));

    const filtered = plannings.filter((p: Planning) => {
      if (filters.roomId && p.roomId !== filters.roomId) return false;
      if (filters.program) {
        const c = courseById.get(p.courseId);
        if (!c) return false;
        if (c.program !== filters.program) return false;
      }
      if (filters.professorId) {
        const a = assignmentByPlanningId.get(p.id);
        if (!a || a.professorId !== filters.professorId) return false;
      }
      return true;
    });

    return filtered.map((p) => {
      const course = courseById.get(p.courseId);
      const room = roomById.get(p.roomId);
      const a = assignmentByPlanningId.get(p.id);
      const prof = a ? profById.get(a.professorId) : undefined;

      const title = `${course?.code || 'Cours'} — ${room?.name || 'Salle'}`;

      return {
        id: p.id,
        title,
        start: isoDateTime(p.date, p.startTime),
        end: isoDateTime(p.date, p.endTime),
        extendedProps: {
          courseId: p.courseId,
          roomId: p.roomId,
          courseName: course?.name || '',
          courseProgram: course?.program || '',
          roomName: room?.name || '',
          professorName: prof ? `${prof.lastName} ${prof.firstName}` : undefined,
          status: p.status,
        },
      };
    });
  },
};
