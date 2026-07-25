import React, { useEffect, useMemo, useState } from 'react';
import type { Course, Room } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { useNavigate } from 'react-router-dom';

export function NewPlanning() {
  const navigate = useNavigate();
  const { state: authState } = useAuth();

  const [courses, setCourses] = useState<Course[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [form, setForm] = useState({
    courseId: '',
    roomId: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '11:00',
  });

  // Fonction pour calculer l'heure de fin basée sur la durée du cours
  const calculateEndTime = (startTime: string, durationMinutes: number): string => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + durationMinutes;
    const endHours = Math.floor(totalMinutes / 60);
    const endMinutes = totalMinutes % 60;
    return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
  };

  useEffect(() => {
    if (!authState.token) return;

    const loadData = async () => {
      setIsLoading(true);
      try {
        const headers = {
          Authorization: `Bearer ${authState.token}`,
          'Content-Type': 'application/json',
        };

        const [coursesRes, roomsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/courses`, { headers }),
          fetch(`${API_BASE_URL}/api/rooms`, { headers }),
        ]);

        if (!coursesRes.ok) throw new Error('Erreur chargement cours');
        if (!roomsRes.ok) throw new Error('Erreur chargement salles');

        const courseRows = (await coursesRes.json()) as any[];
        const roomRows = (await roomsRes.json()) as any[];

        const uiCourses: Course[] = courseRows.map((c: any) => ({
          id: String(c.id),
          name: c.name,
          code: c.code,
          duration: c.duration_minutes,
          program: c.program || '',
          studyLevel: c.study_level || '',
          requiredRoomType: c.required_room_type,
          isArchived: c.is_archived,
        }));

        const uiRooms: Room[] = roomRows.map((r: any) => ({
          id: String(r.id),
          name: r.name,
          type: r.type,
          capacity: r.capacity,
          equipment: [],
          isArchived: r.is_archived,
        }));

        const activeCourses = uiCourses.filter((c) => !c.isArchived);
      const activeRooms = uiRooms.filter((r) => !r.isArchived);

      setCourses(activeCourses);
      setRooms(activeRooms);

        setForm((f) => ({
          ...f,
          courseId: f.courseId || activeCourses[0]?.id || '',
          roomId: f.roomId || activeRooms[0]?.id || '',
        }));
      } catch (err: any) {
        setError(err?.message || 'Erreur de chargement');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [authState.token]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c] as const)), [courses]);

  // Mettre à jour l'heure de fin quand le cours ou l'heure de début change
  useEffect(() => {
    if (form.courseId && form.startTime) {
      const course = courseById.get(form.courseId);
      if (course) {
        const newEndTime = calculateEndTime(form.startTime, course.duration);
        setForm(f => ({ ...f, endTime: newEndTime }));
      }
    }
  }, [form.courseId, form.startTime, courseById]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!authState.token) {
      setError('Non authentifié');
      return;
    }

    try {
      const headers = {
        Authorization: `Bearer ${authState.token}`,
        'Content-Type': 'application/json',
      };

      // Créer la planification sans professeur
      const response = await fetch(`${API_BASE_URL}/api/plannings`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          courseId: form.courseId,
          roomId: form.roomId,
          date: form.date,
          startTime: form.startTime,
          endTime: form.endTime,
        }),
      });

      if (!response.ok) {
        const msg = (await response.json().catch(() => null))?.message;
        throw new Error(msg || `Erreur création (${response.status})`);
      }

      navigate('/plannings');
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const course = courseById.get(form.courseId);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Créer une planification</h1>
        <p className="text-gray-600">Formulaire de création</p>
      </div>

      <div className="panel p-6">
        {error && <div className="mb-4 text-sm text-red-600">{error}</div>}
        {isLoading && <div className="mb-4 text-sm text-gray-600">Chargement...</div>}

        <form className="grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={onSubmit}>
          <div className="md:col-span-2">
            <label htmlFor="new-planning-course" className="block text-sm font-medium text-gray-700 mb-1">Cours</label>
            <select
              id="new-planning-course"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.courseId}
              onChange={(e) => setForm((f) => ({ ...f, courseId: e.target.value }))}
              required
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name} (salle: {c.requiredRoomType})
                </option>
              ))}
            </select>
            {course?.requiredRoomType && (
              <div className="mt-2 text-xs text-gray-500">Salle requise: {course.requiredRoomType}</div>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="new-planning-room" className="block text-sm font-medium text-gray-700 mb-1">Salle</label>
            <select
              id="new-planning-room"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.roomId}
              onChange={(e) => setForm((f) => ({ ...f, roomId: e.target.value }))}
              required
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="new-planning-date" className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              id="new-planning-date"
              type="date"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              required
            />
          </div>

          <div>
            <label htmlFor="new-planning-start-time" className="block text-sm font-medium text-gray-700 mb-1">Heure de début</label>
            <input
              id="new-planning-start-time"
              type="time"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form.startTime}
              onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
              required
            />
          </div>
          <div>
            <label htmlFor="new-planning-end-time" className="block text-sm font-medium text-gray-700 mb-1">Heure de fin (calculée)</label>
            <input
              id="new-planning-end-time"
              type="time"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-50"
              value={form.endTime}
              readOnly
              title="Calculée automatiquement selon la durée du cours"
            />
            {course && (
              <div className="mt-1 text-xs text-gray-500">Durée: {course.duration} minutes</div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <button className="btn-primary" type="submit">
              Enregistrer
            </button>
            <button className="btn-secondary" type="button" onClick={() => navigate('/plannings')}>
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
