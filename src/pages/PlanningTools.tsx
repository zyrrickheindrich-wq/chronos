import React, { useCallback, useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { Course, Professor, ProfessorAssignment, Room, mapPlanningStatusToDisplay } from '../types';
import type { Planning as PlanningType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { mapApiStatusToFrontend } from '../utils/apiMappings';

type ApiPlanningStatus = 'planned' | 'cancelled' | 'needs_correction' | 'PLANNED' | 'CANCELLED' | 'TO_FIX';

type ApiPlanningRow = {
  id: number;
  course_id: number;
  course_name: string;
  course_code: string;
  room_id: number;
  room_name: string;
  room_type: string;
  day_date: string;
  start_time: string;
  end_time: string;
  status: ApiPlanningStatus;
};

type ApiCourseRow = {
  id: number;
  name: string;
  code: string;
  duration_minutes: number;
  program: string;
  study_level: string;
  required_room_type: string;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

type ApiRoomRow = {
  id: number;
  name: string;
  type: string;
  capacity: number;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

type ApiProfessorRow = {
  id: number;
  first_name: string;
  last_name: string;
  specialty: string;
  is_archived: boolean;
  archived_at: string | null;
  archived_by: number | null;
};

type ApiAssignmentRow = {
  id: number;
  created_at: string;
  planning: {
    id: number;
    course_id: number;
    room_id: number;
    day_date: string;
    start_time: string;
    end_time: string;
    status: ApiPlanningStatus;
  };
  professor: {
    id: number;
    first_name: string;
    last_name: string;
  };
};

function statusColor(status: ApiPlanningStatus) {
  const s = mapApiStatusToFrontend(status);
  switch (s) {
    case 'planned':
      return '#00A86B';
    case 'needs_correction':
      return '#FF6B35';
    case 'cancelled':
      return '#6B7280';
    default:
      return '#0055A4';
  }
}

function buildLocalDateTime(dayDateIso: string, time: string) {
  const datePart = String(dayDateIso).slice(0, 10);
  return `${datePart}T${time}`;
}

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvEscape(v: string) {
  const s = v ?? '';
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function PlanningTools() {
  const { state: authState } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [plannings, setPlannings] = useState<PlanningType[]>([]);
  const [assignments, setAssignments] = useState<ProfessorAssignment[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedPlanning, setSelectedPlanning] = useState<PlanningType | null>(null);

  const [filters, setFilters] = useState({
    dateFrom: '',
    dateTo: '',
    roomId: '',
    professorId: '',
    program: '',
    status: '' as '' | PlanningType['status'],
  });

  const refetch = useCallback(
    async (signal?: AbortSignal) => {
      const token = authState.token;
      if (!token) return;

      const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const parseErrorMessage = async (res: Response) => {
        try {
          const j = (await res.json()) as any;
          if (j?.message) return String(j.message);
        } catch {
          // ignore
        }
        try {
          const t = await res.text();
          if (t) return t;
        } catch {
          // ignore
        }
        return `Erreur API (${res.status})`;
      };

      setLoadError(null);

      const [coursesRes, roomsRes, professorsRes, plRes, asRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/courses`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/rooms`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/professors`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/plannings`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/assignments`, { headers, signal }),
      ]);

      if (!coursesRes.ok) {
        throw new Error(await parseErrorMessage(coursesRes));
      }
      if (!roomsRes.ok) {
        throw new Error(await parseErrorMessage(roomsRes));
      }
      if (!professorsRes.ok) {
        throw new Error(await parseErrorMessage(professorsRes));
      }

      if (!plRes.ok) {
        throw new Error(await parseErrorMessage(plRes));
      }
      if (!asRes.ok) {
        throw new Error(await parseErrorMessage(asRes));
      }

      const courseRows = (await coursesRes.json()) as ApiCourseRow[];
      const roomRows = (await roomsRes.json()) as ApiRoomRow[];
      const professorRows = (await professorsRes.json()) as ApiProfessorRow[];
      const plRows = (await plRes.json()) as ApiPlanningRow[];
      const asRows = (await asRes.json()) as ApiAssignmentRow[];

      const uiCourses: Course[] = courseRows.map((c) => ({
        id: String(c.id),
        name: c.name,
        code: c.code,
        duration: c.duration_minutes,
        program: c.program,
        studyLevel: c.study_level,
        requiredRoomType: c.required_room_type,
        isArchived: c.is_archived,
        archivedAt: c.archived_at ?? undefined,
        archivedBy: c.archived_by !== null ? String(c.archived_by) : undefined,
      }));

      const uiRooms: Room[] = roomRows.map((r) => ({
        id: String(r.id),
        name: r.name,
        type: r.type,
        capacity: r.capacity,
        equipment: [],
        isArchived: r.is_archived,
        archivedAt: r.archived_at ?? undefined,
        archivedBy: r.archived_by !== null ? String(r.archived_by) : undefined,
      }));

      const uiProfessors: Professor[] = professorRows.map((p) => ({
        id: String(p.id),
        firstName: p.first_name,
        lastName: p.last_name,
        email: '',
        specialty: p.specialty,
        availability: [],
        isArchived: p.is_archived,
        archivedAt: p.archived_at ?? undefined,
        archivedBy: p.archived_by !== null ? String(p.archived_by) : undefined,
      }));

      const now = new Date().toISOString();
      const uiPlannings: PlanningType[] = plRows.map((p) => {
        const courseId = String(p.course_id);
        const roomId = String(p.room_id);
        return {
          id: String(p.id),
          courseId,
          roomId,
          date: String(p.day_date).slice(0, 10),
          startTime: p.start_time,
          endTime: p.end_time,
          status: mapApiStatusToFrontend(p.status),
          createdAt: now,
          updatedAt: now,
        };
      });

        const uiAssignments: ProfessorAssignment[] = asRows.map((a) => {
          const assignedAt = a.created_at;
          return {
            id: String(a.id),
            planningId: String(a.planning.id),
            professorId: String(a.professor.id),
            assignedAt,
            assignedBy: 'api',
            professor: {
              id: String(a.professor.id),
              firstName: a.professor.first_name,
              lastName: a.professor.last_name,
              email: '',
              specialty: '',
              availability: [],
              isArchived: false,
            },
          };
        });

      setCourses(uiCourses.sort((a, b) => a.code.localeCompare(b.code)));
      setRooms(uiRooms.sort((a, b) => a.name.localeCompare(b.name)));
      setProfessors(uiProfessors.sort((a, b) => a.lastName.localeCompare(b.lastName)));
      setPlannings(uiPlannings);
      setAssignments(uiAssignments);
    },
    [authState.token]
  );

  useEffect(() => {
    if (!authState.token) return;

    const controller = new AbortController();
    refetch(controller.signal).catch((e: any) => {
      if (e?.name === 'AbortError') return;
      setLoadError(e?.message || 'Erreur de chargement');
    });

    return () => controller.abort();
  }, [authState.token, refetch]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c] as const)), [courses]);
  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r] as const)), [rooms]);
  const professorById = useMemo(() => new Map(professors.map((p) => [p.id, p] as const)), [professors]);
  const assignmentByPlanningId = useMemo(() => new Map(assignments.map((a) => [a.planningId, a] as const)), [assignments]);

  const programs = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) if (c.program) set.add(c.program);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const rows = useMemo(() => {
    return plannings
      .filter((p) => {
        if (filters.status && p.status !== filters.status) return false;
        if (filters.dateFrom && p.date < filters.dateFrom) return false;
        if (filters.dateTo && p.date > filters.dateTo) return false;
        if (filters.roomId && p.roomId !== filters.roomId) return false;

        const course = courseById.get(p.courseId);
        if (filters.program && course?.program !== filters.program) return false;

        if (filters.professorId) {
          const a = assignmentByPlanningId.get(p.id);
          if (!a || a.professorId !== filters.professorId) return false;
        }

        return true;
      })
      .map((p) => {
        const course = courseById.get(p.courseId);
        const room = roomById.get(p.roomId);
        const a = assignmentByPlanningId.get(p.id);
        const prof = a ? professorById.get(a.professorId) : undefined;
        return {
          planning: p,
          course,
          room,
          professor: prof,
        };
      });
  }, [plannings, filters, assignmentByPlanningId, courseById, roomById, professorById]);

  const calendarEvents = useMemo(() => {
    const out = [] as any[];

    for (const r of rows) {
      const planningId = r.planning.id;
      const professorName = r.professor ? `${r.professor.firstName} ${r.professor.lastName}` : undefined;

      const title = `${r.course?.code || r.planning.courseId} - ${r.room?.name || r.planning.roomId}${professorName ? ` (${professorName})` : ''}`;

      const backendStatus: ApiPlanningStatus =
        r.planning.status as ApiPlanningStatus;

      out.push({
        id: planningId,
        title,
        start: buildLocalDateTime(r.planning.date, r.planning.startTime),
        end: buildLocalDateTime(r.planning.date, r.planning.endTime),
        extendedProps: {
          planningId,
          status: backendStatus,
          courseCode: r.course?.code || '',
          courseName: r.course?.name || '',
          roomName: r.room?.name || '',
          professorName,
        },
      });
    }

    return out;
  }, [rows]);

  const exportJson = () => {
    const payload = rows.map((r) => ({
      ...r.planning,
      courseCode: r.course?.code || '',
      courseName: r.course?.name || '',
      program: r.course?.program || '',
      roomName: r.room?.name || '',
      professorName: r.professor ? `${r.professor.lastName} ${r.professor.firstName}` : '',
    }));

    downloadFile(`planning_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
  };

  const exportCsv = () => {
    const header = ['date', 'startTime', 'endTime', 'status', 'courseCode', 'courseName', 'program', 'roomName', 'professorName'];
    const lines = [header.join(',')];

    for (const r of rows) {
      const p = r.planning;
      const values = [
        p.date,
        p.startTime,
        p.endTime,
        p.status,
        r.course?.code || '',
        r.course?.name || '',
        r.course?.program || '',
        r.room?.name || '',
        r.professor ? `${r.professor.lastName} ${r.professor.firstName}` : '',
      ].map((v) => csvEscape(String(v)));
      lines.push(values.join(','));
    }

    downloadFile(`planning_${new Date().toISOString().slice(0, 10)}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Planning</h1>
        <p className="text-gray-600">Vue table du planning avec filtres et export.</p>
      </div>

      {loadError && (
        <div className="panel p-4 mb-6">
          <div className="text-sm text-red-700">{loadError}</div>
        </div>
      )}

      <div className="panel p-4 mb-6">
        <FullCalendar
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          timeZone="local"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'timeGridDay,timeGridWeek,dayGridMonth',
          }}
          allDaySlot={false}
          slotMinTime="07:00:00"
          slotMaxTime="22:00:00"
          height="auto"
          events={calendarEvents}
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          nowIndicator
          eventClick={(info) => {
            const planningId = info.event.id;
            const planning = plannings.find(p => p.id === planningId);
            if (planning) {
              setSelectedPlanning(planning);
            }
          }}
          eventDidMount={(info) => {
            const status = (info.event.extendedProps as any)?.status as ApiPlanningStatus | undefined;
            const color = status ? statusColor(status) : '#0055A4';
            info.el.style.borderColor = color;
            info.el.style.backgroundColor = color;
            info.el.style.color = '#ffffff';
          }}
        />
      </div>

      <div className="panel p-6 mb-6">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-gray-900">Filtres</h2>
          <div className="flex items-center gap-3">
            <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={exportCsv}>
              Export CSV
            </button>
            <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={exportJson}>
              Export JSON
            </button>
          </div>
        </div>

        <div className="mt-2 text-xs text-gray-500">Filtres limités aux données planifiées (chargées depuis l’API).</div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-6 gap-3">
          <div>
            <label htmlFor="tools-filter-date-from" className="block text-sm font-medium text-gray-700 mb-1">Du</label>
            <input
              id="tools-filter-date-from"
              type="date"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.dateFrom}
              onChange={(e) => setFilters((f) => ({ ...f, dateFrom: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="tools-filter-date-to" className="block text-sm font-medium text-gray-700 mb-1">Au</label>
            <input
              id="tools-filter-date-to"
              type="date"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.dateTo}
              onChange={(e) => setFilters((f) => ({ ...f, dateTo: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="tools-filter-room" className="block text-sm font-medium text-gray-700 mb-1">Salle</label>
            <select
              id="tools-filter-room"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.roomId}
              onChange={(e) => setFilters((f) => ({ ...f, roomId: e.target.value }))}
            >
              <option value="">Toutes</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.type})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tools-filter-professor" className="block text-sm font-medium text-gray-700 mb-1">Professeur</label>
            <select
              id="tools-filter-professor"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.professorId}
              onChange={(e) => setFilters((f) => ({ ...f, professorId: e.target.value }))}
            >
              <option value="">Tous</option>
              {professors.filter((p) => !p.isArchived).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tools-filter-program" className="block text-sm font-medium text-gray-700 mb-1">Programme</label>
            <select
              id="tools-filter-program"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.program}
              onChange={(e) => setFilters((f) => ({ ...f, program: e.target.value }))}
            >
              <option value="">Tous</option>
              {programs.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="tools-filter-status" className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
            <select
              id="tools-filter-status"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value as any }))}
            >
              <option value="">Tous</option>
              <option value="planned">Planifié</option>
              <option value="needs_correction">À corriger</option>
              <option value="cancelled">Annulé</option>
            </select>
          </div>
        </div>
      </div>

      <div className="panel p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Résultats</h2>
          <div className="text-sm text-gray-500">{rows.length} élément(s)</div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Date</th>
                <th className="py-2">Plage</th>
                <th className="py-2">Cours</th>
                <th className="py-2">Programme</th>
                <th className="py-2">Salle</th>
                <th className="py-2">Professeur</th>
                <th className="py-2">Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.planning.id} className="border-t border-gray-100">
                  <td className="py-2 font-medium">{r.planning.date}</td>
                  <td className="py-2">{r.planning.startTime} - {r.planning.endTime}</td>
                  <td className="py-2">{r.course ? `${r.course.code} — ${r.course.name}` : r.planning.courseId}</td>
                  <td className="py-2">{r.course?.program || '-'}</td>
                  <td className="py-2">{r.room ? `${r.room.name} (${r.room.type})` : r.planning.roomId}</td>
                  <td className="py-2">{r.professor ? `${r.professor.lastName} ${r.professor.firstName}` : 'Non affecté'}</td>
                  <td className="py-2">{mapPlanningStatusToDisplay(r.planning.status)}</td>
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td className="py-3 text-gray-500" colSpan={7}>Aucun résultat.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modale de détails de planification */}
      {selectedPlanning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4" onClick={() => setSelectedPlanning(null)}>
          <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl border border-gray-200" onClick={(e) => e.stopPropagation()}>
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Détails de la planification</div>
                <div className="text-lg font-semibold text-gray-900">
                  {courses.find(c => c.id === selectedPlanning.courseId)?.code} - {courses.find(c => c.id === selectedPlanning.courseId)?.name}
                </div>
              </div>
              <button type="button" className="text-gray-500 hover:text-gray-700" onClick={() => setSelectedPlanning(null)}>
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <div className="text-sm font-medium text-gray-700">Salle</div>
                  <div className="text-gray-900">{rooms.find(r => r.id === selectedPlanning.roomId)?.name}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Date</div>
                  <div className="text-gray-900">{selectedPlanning.date}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Horaire</div>
                  <div className="text-gray-900">{selectedPlanning.startTime} - {selectedPlanning.endTime}</div>
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-700">Statut</div>
                  <div className="text-gray-900">{mapPlanningStatusToDisplay(selectedPlanning.status)}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-sm font-medium text-gray-700">Professeur</div>
                  <div className="text-gray-900">
                    {(() => {
                      const assignment = assignments.find(a => a.planningId === selectedPlanning.id);
                      if (assignment) {
                        const prof = professors.find(p => p.id === assignment.professorId);
                        return prof ? `${prof.lastName} ${prof.firstName}` : 'Non affecté';
                      }
                      return 'Non affecté';
                    })()}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900"
                  onClick={() => setSelectedPlanning(null)}
                >
                  Fermer
                </button>
                <button
                  type="button"
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  onClick={() => {
                    window.location.href = '/plannings';
                  }}
                >
                  Gérer dans Planifications
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
