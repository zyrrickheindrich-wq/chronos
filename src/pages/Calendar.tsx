import React, { useCallback, useEffect, useMemo, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import { CalendarEvent, CalendarFilters, Course, Professor, Room, mapPlanningStatusToDisplay } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import { ProfessorMatchingService, DEFAULT_CONFIG, ProfessorMatch } from '../services/professorMatchingService';
import { mapApiStatusToFrontend } from '../utils/apiMappings';

type ApiPlanningStatus = 'planned' | 'cancelled' | 'needs_correction' | 'PLANNED' | 'CANCELLED' | 'TO_FIX';

type ApiPlanningRow = {
  id: number;
  course_id: number;
  course_name: string;
  course_code: string;
  course_duration_minutes: number;
  course_program: string;
  course_study_level: string;
  course_required_room_type: string;
  room_id: number;
  room_name: string;
  room_type: string;
  room_capacity: number;
  day_date: string;
  start_time: string;
  end_time: string;
  status: ApiPlanningStatus;
  created_at: string;
  created_by: string;
  assignment_id: number | null;
  professor_id: number | null;
  professor_first_name: string | null;
  professor_last_name: string | null;
  assignment_created_at: string | null;
};

function buildLocalDateTime(dayDateIso: string, time: string) {
  try {
    const datePart = String(dayDateIso).slice(0, 10);
    if (!datePart || datePart === 'null' || datePart === 'undefined') {
      throw new Error('Invalid date format');
    }
    return `${datePart}T${time}`;
  } catch (error) {
    console.error('Error building local datetime:', error);
    return new Date().toISOString().slice(0, 16);
  }
}

export function Calendar() {
  const { state: authState } = useAuth();
  const [filters, setFilters] = useState<CalendarFilters>({});
  const [showCancelled, setShowCancelled] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [apiPlannings, setApiPlannings] = useState<ApiPlanningRow[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [selectedProfessor, setSelectedProfessor] = useState<string>('');
  const [professorMatches, setProfessorMatches] = useState<ProfessorMatch[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Initialize the professor matching service
  const matchingService = useMemo(() => new ProfessorMatchingService(DEFAULT_CONFIG), []);

  const handleUnassignProfessor = async () => {
    if (!selectedEvent || !authState.token) return;
    const extendedProps = selectedEvent.extendedProps;
    const assignmentId = extendedProps?.assignmentId;
    if (!assignmentId) return;

    try {
      const response = await fetch(`${API_BASE_URL}/api/assignments/${assignmentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${authState.token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({} as any));
        throw new Error(error.message || 'Erreur lors du retrait');
      }

      const controller = new AbortController();
      await refetch(controller.signal);
      setRefreshKey(k => k + 1);
      setSelectedEvent(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors du retrait');
    }
  };

  const handleCancelPlanning = async (planningId: string) => {
    if (!authState.token) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authState.token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erreur lors de l\'annulation');
      }

      // Re-fetch les données pour mettre à jour le calendrier
      const controller = new AbortController();
      await refetch(controller.signal);
      setRefreshKey(k => k + 1);
      setSelectedEvent(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'annulation');
    }
  };

  const handleOpenAssignmentModal = async () => {
    if (!selectedEvent || !authState.token) return;
    
    try {
      // Récupérer tous les professeurs disponibles
      const response = await fetch(`${API_BASE_URL}/api/professors`, {
        headers: {
          Authorization: `Bearer ${authState.token}`,
        },
      });

      if (!response.ok) throw new Error('Erreur lors du chargement des professeurs');
      
      const professorsData = (await response.json()) as any[];
      const uiProfessors: Professor[] = professorsData.map((p: any) => ({
        id: String(p.id),
        firstName: String(p.first_name ?? ''),
        lastName: String(p.last_name ?? ''),
        email: String(p.email ?? ''),
        specialty: String(p.specialty ?? ''),
        availability: [],
        isArchived: Boolean(p.is_archived),
        archivedAt: p.archived_at ?? undefined,
        archivedBy: p.archived_by !== null && p.archived_by !== undefined ? String(p.archived_by) : undefined,
      }));

      const nonArchived = uiProfessors.filter((p) => !p.isArchived);

      // Build a course object from the selected event
      const course: Course = {
        id: selectedEvent.extendedProps.courseId,
        code: selectedEvent.extendedProps.courseCode || '',
        name: selectedEvent.extendedProps.courseName || '',
        program: selectedEvent.extendedProps.courseProgram || '',
        studyLevel: '',
        duration: 0,
        requiredRoomType: '',
        isArchived: false,
      };

      // Use the new matching service
      const matches = matchingService.findCompatibleProfessors(course, nonArchived);
      
      // Filtrer pour ne garder que les professeurs avec un score > 0
      const goodMatches = matches.filter(m => m.score > 0);
      
      // Si on a des bons matches, les utiliser. Sinon, limiter à 10 professeurs
      if (goodMatches.length > 0) {
        setProfessorMatches(goodMatches);
      } else {
        // Limiter à 10 professeurs pour éviter une liste trop longue
        const limitedMatches = matches.slice(0, 10);
        setProfessorMatches(limitedMatches);
      }
      setSelectedProfessor('');
      setShowAssignmentModal(true);
    } catch (error: any) {
      alert(error.message || 'Erreur lors du chargement des professeurs');
    }
  };

  const handleAssignProfessor = async () => {
    if (!selectedEvent || !selectedProfessor || !authState.token) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authState.token}`,
        },
        body: JSON.stringify({
          planningId: parseInt(selectedEvent.id, 10),
          professorId: parseInt(selectedProfessor, 10),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Erreur lors de l\'affectation');
      }

      // Re-fetch les données pour mettre à jour le calendrier
      const controller = new AbortController();
      await refetch(controller.signal);
      setRefreshKey(k => k + 1);
      setShowAssignmentModal(false);
      setSelectedEvent(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'affectation');
    }
  };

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

      const [coursesRes, plRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/courses`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/plannings${showCancelled ? '?include_cancelled=true' : ''}`, { headers, signal }),
      ]);

      if (!coursesRes.ok) throw new Error(await parseErrorMessage(coursesRes));
      if (!plRes.ok) throw new Error(await parseErrorMessage(plRes));

      const courseRows = (await coursesRes.json()) as any[];
      const plRows = (await plRes.json()) as ApiPlanningRow[];

      setApiPlannings(plRows);

      // Utiliser tous les cours de la base de données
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

      // Extraire les salles depuis les planifications
      const uiRooms: Room[] = [];
      const roomSeen = new Set<string>();

      for (const p of plRows) {
        const roomId = String(p.room_id);

        if (!roomSeen.has(roomId)) {
          roomSeen.add(roomId);
          uiRooms.push({
            id: roomId,
            name: p.room_name,
            type: p.room_type,
            capacity: 0,
            equipment: [],
            isArchived: false,
          });
        }
      }

      const profById = new Map<string, Professor>();
      for (const p of plRows) {
        if (p.professor_id) {
          const id = String(p.professor_id);
          if (!profById.has(id)) {
            profById.set(id, {
              id,
              firstName: p.professor_first_name || '',
              lastName: p.professor_last_name || '',
              email: '',
              specialty: '',
              availability: [],
              isArchived: false,
            });
          }
        }
      }

      // Récupérer tous les professeurs pour le filtre
      const professorsRes = await fetch(`${API_BASE_URL}/api/professors`, { headers, signal });
      if (professorsRes.ok) {
        const allProfessorsData = (await professorsRes.json()) as any[];
        const allProfessors: Professor[] = allProfessorsData
          .filter((p: any) => !p.is_archived)
          .map((p: any) => ({
            id: String(p.id),
            firstName: String(p.first_name ?? ''),
            lastName: String(p.last_name ?? ''),
            email: String(p.email ?? ''),
            specialty: String(p.specialty ?? ''),
            availability: [],
            isArchived: false,
          }));
        setProfessors(allProfessors.sort((a, b) => a.lastName.localeCompare(b.lastName)));
      } else {
        setProfessors(Array.from(profById.values()).sort((a, b) => a.lastName.localeCompare(b.lastName)));
      }
      
      setCourses(uiCourses.sort((a, b) => a.code.localeCompare(b.code)));
      setRooms(uiRooms.sort((a, b) => a.name.localeCompare(b.name)));
    },
    [authState.token, showCancelled]
  );

  useEffect(() => {
    if (!authState.token) return;

    const controller = new AbortController();
    refetch(controller.signal).catch((e: any) => {
      if (e?.name === 'AbortError') return;
      setLoadError(e?.message || 'Erreur de chargement');
    });

    return () => controller.abort();
  }, [authState.token, refetch, showCancelled]);

  const programs = useMemo(() => {
    const set = new Set<string>();
    for (const c of courses) if (c.program) set.add(c.program);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const events = useMemo(() => {
    return apiPlannings
      .filter((p) => {
        if (filters.roomId && String(p.room_id) !== filters.roomId) return false;

        if (filters.professorId) {
          if (!p.professor_id || String(p.professor_id) !== filters.professorId) return false;
        }

        if (filters.program && p.course_program !== filters.program) return false;

        return true;
      })
      .map((p) => {
        const professorName = p.professor_first_name && p.professor_last_name 
          ? `${p.professor_first_name} ${p.professor_last_name}` 
          : undefined;

        const title = `${p.course_code} - ${p.room_name}${professorName ? ` (${professorName})` : ''}`;

        return {
          id: String(p.id),
          title,
          start: buildLocalDateTime(p.day_date, p.start_time),
          end: buildLocalDateTime(p.day_date, p.end_time),
          extendedProps: {
            courseId: String(p.course_id),
            courseCode: p.course_code,
            roomId: String(p.room_id),
            courseName: p.course_name,
            courseProgram: p.course_program || '',
            roomName: p.room_name,
            professorName,
            assignmentId: p.assignment_id !== null ? String(p.assignment_id) : undefined,
            status: mapApiStatusToFrontend(p.status),
          },
        } satisfies CalendarEvent;
      });
  }, [apiPlannings, filters]);

  const statusColor = (status: CalendarEvent['extendedProps']['status']) => {
    switch (status) {
      case 'planned':
        return '#00A86B';
      case 'needs_correction':
        return '#FF6B35';
      case 'cancelled':
        return '#6B7280';
      default:
        return '#0055A4';
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Calendrier</h1>
        <p className="text-gray-600">Vue jour/semaine avec filtres (salle, professeur, programme).</p>
      </div>

      {loadError && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-sm text-red-700">{loadError}</div>
        </div>
      )}

      <div className="mb-6 p-6 bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Salle</label>
            <select
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              value={filters.roomId || ''}
              onChange={(e) => setFilters((f) => ({ ...f, roomId: e.target.value || undefined }))}
            >
              <option value="">Toutes</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.type === 'classe' ? 'Classe' : 'Labo'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Professeur</label>
            <select
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              value={filters.professorId || ''}
              onChange={(e) => setFilters((f) => ({ ...f, professorId: e.target.value || undefined }))}
            >
              <option value="">Tous</option>
              {professors.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.lastName} {p.firstName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Programme</label>
            <select
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              value={filters.program || ''}
              onChange={(e) => setFilters((f) => ({ ...f, program: e.target.value || undefined }))}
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
            <label className="block text-sm font-semibold text-gray-700 mb-2">Affichage</label>
            <div className="flex items-center h-10">
              <input
                type="checkbox"
                id="showCancelled"
                checked={showCancelled}
                onChange={(e) => setShowCancelled(e.target.checked)}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 mr-2"
              />
              <label htmlFor="showCancelled" className="text-sm text-gray-700 cursor-pointer select-none">
                Afficher les annulées
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-200">
        <FullCalendar
          key={refreshKey}
          plugins={[timeGridPlugin, dayGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'timeGridDay,timeGridWeek,dayGridMonth',
          }}
          allDaySlot={false}
          slotMinTime="07:00:00"
          slotMaxTime="22:00:00"
          height="auto"
          events={events}
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          nowIndicator
          eventDidMount={(info) => {
            const ev = info.event;
            const status = ev.extendedProps.status as CalendarEvent['extendedProps']['status'] | undefined;
            const color = status ? statusColor(status) : '#0055A4';
            info.el.style.borderColor = color;
            info.el.style.backgroundColor = color;
            info.el.style.color = '#ffffff';
            const courseName = ev.extendedProps.courseName;
            const roomName = ev.extendedProps.roomName;
            const professorName = ev.extendedProps.professorName;
            info.el.title = `${courseName || ev.title}\n${roomName || ''}${professorName ? `\n${professorName}` : ''}`;
          }}
          eventClick={(arg) => {
            const ep = arg.event.extendedProps;
            setSelectedEvent({
              id: arg.event.id,
              title: arg.event.title,
              start: arg.event.start?.toISOString() || '',
              end: arg.event.end?.toISOString() || '',
              extendedProps: {
                courseId: ep.courseId,
                courseCode: ep.courseCode,
                roomId: ep.roomId,
                courseName: ep.courseName,
                courseProgram: ep.courseProgram,
                roomName: ep.roomName,
                professorName: ep.professorName,
                assignmentId: ep.assignmentId,
                status: ep.status,
              },
            });
          }}
        />
      </div>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-gray-200 transform transition-all duration-200 scale-100">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Détails de la séance</div>
                <div className="text-xl font-bold text-gray-900">{selectedEvent.extendedProps.courseName || selectedEvent.title}</div>
              </div>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                onClick={() => setSelectedEvent(null)}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs font-medium text-gray-500 mb-1">Salle</div>
                  <div className="text-sm font-semibold text-gray-900">{selectedEvent.extendedProps.roomName || '-'}</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs font-medium text-gray-500 mb-1">Professeur</div>
                  <div className="text-sm font-semibold text-gray-900">{selectedEvent.extendedProps.professorName || 'Non affecté'}</div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 rounded-lg p-3">
                  <div className="text-xs font-medium text-blue-600 mb-1">Plage horaire</div>
                  <div className="text-sm font-semibold text-blue-900">{formatTime(selectedEvent.start)} - {formatTime(selectedEvent.end)}</div>
                </div>
                <div className={`rounded-lg p-3 ${
                  selectedEvent.extendedProps.status === 'planned' ? 'bg-green-50' :
                  selectedEvent.extendedProps.status === 'cancelled' ? 'bg-red-50' : 'bg-orange-50'
                }`}>
                  <div className={`text-xs font-medium mb-1 ${
                    selectedEvent.extendedProps.status === 'planned' ? 'text-green-600' :
                    selectedEvent.extendedProps.status === 'cancelled' ? 'text-red-600' : 'text-orange-600'
                  }`}>Statut</div>
                  <div className={`text-sm font-semibold ${
                    selectedEvent.extendedProps.status === 'planned' ? 'text-green-900' :
                    selectedEvent.extendedProps.status === 'cancelled' ? 'text-red-900' : 'text-orange-900'
                  }`}>{mapPlanningStatusToDisplay(selectedEvent.extendedProps.status)}</div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex gap-3">
              {selectedEvent.extendedProps.status === 'planned' && (
                <>
                  {!selectedEvent.extendedProps.professorName ? (
                    <button
                      type="button"
                      className="flex-1 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                      onClick={handleOpenAssignmentModal}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                        </svg>
                        Affecter un professeur
                      </div>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="flex-1 px-4 py-2.5 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 transition-colors shadow-sm"
                      onClick={() => {
                        if (window.confirm('Retirer le professeur de cette séance ?')) {
                          handleUnassignProfessor();
                        }
                      }}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7a4 4 0 11-8 0 4 4 0 018 0zM9 14a6 6 0 00-6 6v1h12v-1a6 6 0 00-6-6zM21 12h-6" />
                        </svg>
                        Retirer le professeur
                      </div>
                    </button>
                  )}
                  <button
                    type="button"
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors shadow-sm"
                    onClick={() => {
                      if (window.confirm('Êtes-vous sûr de vouloir annuler cette séance ?')) {
                        handleCancelPlanning(selectedEvent.id);
                      }
                    }}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Annuler la séance
                    </div>
                  </button>
                </>
              )}
              {selectedEvent.extendedProps.status === 'needs_correction' && (
                <button
                  type="button"
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                  onClick={handleOpenAssignmentModal}
                >
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                    </svg>
                    Affecter un professeur
                  </div>
                </button>
              )}
              {selectedEvent.extendedProps.status === 'cancelled' && (
                <button
                  type="button"
                  className="flex-1 px-4 py-2.5 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors shadow-sm"
                  onClick={async () => {
                    if (!window.confirm('Réactiver cette séance ?')) return;
                    try {
                      const response = await fetch(`${API_BASE_URL}/api/plannings/${selectedEvent.id}/reactivate`, {
                        method: 'PATCH',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${authState.token}`,
                        },
                      });
                      if (!response.ok) {
                        const error = await response.json().catch(() => ({} as any));
                        throw new Error(error.message || 'Erreur lors de la réactivation');
                      }
                      const controller = new AbortController();
                      await refetch(controller.signal);
                      setRefreshKey(k => k + 1);
                      setSelectedEvent(null);
                    } catch (error: any) {
                      alert(error.message || 'Erreur lors de la réactivation');
                    }
                  }}
                >
                  <div className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Réactiver la séance
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modale d'affectation de professeur */}
      {showAssignmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-gray-200 transform transition-all duration-200 scale-100">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Affecter un professeur</div>
                <div className="text-lg font-bold text-gray-900">
                  {selectedEvent?.extendedProps.courseName}
                </div>
              </div>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-lg"
                onClick={() => setShowAssignmentModal(false)}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Professeur
                </label>
                <div className="space-y-1 max-h-96 overflow-y-auto">
                  {professorMatches.map((match) => (
                    <div
                      key={match.professor.id}
                      className={`border rounded p-1.5 cursor-pointer transition-colors ${
                        selectedProfessor === match.professor.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => setSelectedProfessor(match.professor.id)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium text-gray-900 truncate">
                            {match.professor.lastName} {match.professor.firstName}
                          </div>
                          <div className="text-xs text-gray-500 truncate">{match.professor.specialty}</div>
                        </div>
                        <div className={`text-sm font-bold ml-2 flex-shrink-0 ${
                          match.score >= 80 ? 'text-green-600' :
                          match.score >= 60 ? 'text-yellow-600' :
                          match.score >= 40 ? 'text-orange-600' : 'text-red-600'
                        }`}>
                          {match.score}%
                        </div>
                      </div>
                    </div>
                  ))}
                  {professorMatches.length === 0 && (
                    <div className="text-center py-4 text-gray-500">
                      Aucun professeur compatible trouvé
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  onClick={() => setShowAssignmentModal(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium shadow-sm"
                  onClick={handleAssignProfessor}
                  disabled={!selectedProfessor}
                >
                  Affecter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
