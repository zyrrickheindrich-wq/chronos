import { dataStore } from './dataStore';
import { planningsService, PlanningsError } from './planningsService';

function clearAll() {
  localStorage.clear();
}

describe('planningsService', () => {
  beforeEach(() => {
    clearAll();
    dataStore.ensureSeeded();
  });

  test('create prevents room overlap on same date', () => {
    const course = dataStore.courses.list()[0];
    const room = dataStore.rooms.list().find((r) => r.type === course.requiredRoomType) || dataStore.rooms.list()[0];

    planningsService.create({
      courseId: course.id,
      roomId: room.id,
      date: '2024-01-01',
      startTime: '09:00',
      endTime: '10:00',
    });

    expect(() =>
      planningsService.create({
        courseId: course.id,
        roomId: room.id,
        date: '2024-01-01',
        startTime: '09:30',
        endTime: '10:30',
      })
    ).toThrow(PlanningsError);
  });

  test('update validates and prevents room overlap', () => {
    const course = dataStore.courses.list()[0];
    const room = dataStore.rooms.list().find((r) => r.type === course.requiredRoomType) || dataStore.rooms.list()[0];

    const p1 = planningsService.create({
      courseId: course.id,
      roomId: room.id,
      date: '2024-01-01',
      startTime: '09:00',
      endTime: '10:00',
    });

    const p2 = planningsService.create({
      courseId: course.id,
      roomId: room.id,
      date: '2024-01-01',
      startTime: '10:00',
      endTime: '11:00',
    });

    expect(() => planningsService.update(p2.id, { startTime: '09:30', endTime: '10:30' })).toThrow(PlanningsError);

    const updated = planningsService.update(p2.id, { startTime: '11:00', endTime: '12:00' });
    expect(updated.startTime).toBe('11:00');

    // sanity: p1 unchanged
    expect(planningsService.list().find((p) => p.id === p1.id)?.startTime).toBe('09:00');
  });

  test('cancel marks planning cancelled and remove requires cancelled for future', () => {
    const course = dataStore.courses.list()[0];
    const room = dataStore.rooms.list().find((r) => r.type === course.requiredRoomType) || dataStore.rooms.list()[0];

    const future = '2999-01-01';

    const p = planningsService.create({
      courseId: course.id,
      roomId: room.id,
      date: future,
      startTime: '09:00',
      endTime: '10:00',
    });

    expect(() => planningsService.remove(p.id)).toThrow(PlanningsError);

    const cancelled = planningsService.cancel(p.id);
    expect(cancelled.status).toBe('cancelled');

    expect(() => planningsService.remove(p.id)).not.toThrow();
    expect(planningsService.list().some((x) => x.id === p.id)).toBe(false);
  });
});
