import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Course, Planning, Professor, ProfessorAssignment, Room, mapPlanningStatusToDisplay } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';
import { ProfessorMatchingService, DEFAULT_CONFIG, ProfessorMatch } from '../services/professorMatchingService';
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

export function Plannings() {
  const { state } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [plannings, setPlannings] = useState<Planning[]>([]);
  const [assignments, setAssignments] = useState<ProfessorAssignment[]>([]);
  const [error, setError] = useState<string>('');
  const [actionError, setActionError] = useState<string>('');
  const [editingPlanningId, setEditingPlanningId] = useState<string | null>(null);
  const [assigningPlanningId, setAssigningPlanningId] = useState<string | null>(null);
  const [selectedProfessor, setSelectedProfessor] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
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

  const [selectedProfessorByPlanning, setSelectedProfessorByPlanning] = useState<Record<string, string>>({});

  const [filters, setFilters] = useState({
    date: '',
    courseId: '',
    roomId: '',
    professorId: '',
    status: '' as '' | Planning['status'],
  });

  const [editForm, setEditForm] = useState({
    courseId: '',
    roomId: '',
    date: '',
    startTime: '',
    endTime: '',
  });

  // Initialize the professor matching service
  const matchingService = useMemo(() => new ProfessorMatchingService(DEFAULT_CONFIG), []);

  const getProfessorMatchesForCourseId = useCallback((courseId: string): ProfessorMatch[] => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) {
      // Limiter à 10 professeurs si pas de cours
      return professors
        .filter((p) => !p.isArchived)
        .slice(0, 10)
        .map((p) => ({
          professor: p,
          score: 0,
          matchedTokens: [],
          matchedDomains: [],
          professorDomains: [],
          courseContext: matchingService.extractCourseContext({
            id: '',
            code: '',
            name: '',
            duration: 0,
            program: '',
            studyLevel: '',
            requiredRoomType: '',
            isArchived: false,
          }),
        }));
    }

    const nonArchivedProfessors = professors.filter((p) => !p.isArchived);
    const matches = matchingService.findCompatibleProfessors(course, nonArchivedProfessors);
    
    // Filtrer pour ne garder que les professeurs avec un score > 0
    const goodMatches = matches.filter(m => m.score > 0);
    
    // Si on a des bons matches, les utiliser. Sinon, limiter à 10 professeurs
    if (goodMatches.length > 0) {
      return goodMatches;
    }
    
    return matches.slice(0, 10);
  }, [courses, professors, matchingService]);

  const getCompatibleProfessorsForCourseId = useCallback((courseId: string) => {
    return getProfessorMatchesForCourseId(courseId).map((m) => m.professor);
  }, [getProfessorMatchesForCourseId]);

  const getProfessorMatchesForPlanningId = useCallback((planningId: string): ProfessorMatch[] => {
    const planning = plannings.find((p) => p.id === planningId);
    if (!planning) return [];
    const matches = getProfessorMatchesForCourseId(planning.courseId);
    // Filtrer pour ne garder que les professeurs avec un score > 0
    const goodMatches = matches.filter(m => m.score > 0);
    // Si on a des bons matches, les utiliser. Sinon, limiter à 10 professeurs
    return goodMatches.length > 0 ? goodMatches : matches.slice(0, 10);
  }, [plannings, getProfessorMatchesForCourseId]);

  const parseErrorMessage = useCallback(async (res: Response) => {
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
  }, []);

  const refetch = useCallback(
    async (signal?: AbortSignal) => {
      const token = state.token;
      if (!token) return;

      const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const [plRes, asRes, profRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/plannings?include_cancelled=true`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/assignments`, { headers, signal }),
        fetch(`${API_BASE_URL}/api/professors`, { headers, signal }),
      ]);

      if (!plRes.ok) throw new Error(await parseErrorMessage(plRes));
      if (!asRes.ok) throw new Error(await parseErrorMessage(asRes));
      if (!profRes.ok) throw new Error(await parseErrorMessage(profRes));

      const plRows = (await plRes.json()) as ApiPlanningRow[];
      const asRows = (await asRes.json()) as ApiAssignmentRow[];
      const profRows = (await profRes.json()) as any[];

      const uiCourses: Course[] = [];
      const uiRooms: Room[] = [];
      const courseSeen = new Set<string>();
      const roomSeen = new Set<string>();

      const uiPlannings: Planning[] = plRows.map((p) => {
        const courseId = String(p.course_id);
        const roomId = String(p.room_id);

        if (!courseSeen.has(courseId)) {
          courseSeen.add(courseId);
          uiCourses.push({
            id: courseId,
            name: p.course_name,
            code: p.course_code,
            duration: 0,
            program: '',
            studyLevel: '',
            requiredRoomType: '',
            isArchived: false,
          });
        }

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

        const now = new Date().toISOString();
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

      const uiAssignments: ProfessorAssignment[] = asRows.map((a) => ({
        id: String(a.id),
        planningId: String(a.planning.id),
        professorId: String(a.professor.id),
        assignedAt: a.created_at,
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
      }));

      // Utiliser tous les professeurs de l'API, pas seulement ceux affectés
      const uiProfessors: Professor[] = profRows.map((p: any) => ({
        id: String(p.id),
        firstName: p.first_name,
        lastName: p.last_name,
        email: '',
        specialty: p.specialty || '',
        availability: [],
        isArchived: p.is_archived,
      }));

      setCourses(uiCourses.sort((a, b) => a.code.localeCompare(b.code)));
      setRooms(uiRooms.sort((a, b) => a.name.localeCompare(b.name)));
      setProfessors(uiProfessors.filter((p) => !p.isArchived).sort((a, b) => a.lastName.localeCompare(b.lastName)));
      setPlannings(uiPlannings);
      setAssignments(uiAssignments);
    },
    [parseErrorMessage, state.token]
  );

  useEffect(() => {
    if (!state.token) return;
    const controller = new AbortController();
    refetch(controller.signal).catch((e: any) => {
      if (e?.name === 'AbortError') return;
      setError(e?.message || 'Erreur');
    });
    return () => controller.abort();
  }, [refetch, state.token]);

  useEffect(() => {
    if (!form.courseId && courses.length > 0) {
      setForm((f) => ({ ...f, courseId: courses[0].id }));
    }
  }, [courses, form.courseId]);

  useEffect(() => {
    if (!form.roomId && rooms.length > 0) {
      setForm((f) => ({ ...f, roomId: rooms[0].id }));
    }
  }, [rooms, form.roomId]);

  const courseById = useMemo(() => new Map(courses.map((c) => [c.id, c])), [courses]);
  const roomById = useMemo(() => new Map(rooms.map((r) => [r.id, r])), [rooms]);
  const professorById = useMemo(() => new Map(professors.map((p) => [p.id, p])), [professors]);
  const assignmentByPlanningId = useMemo(() => {
    const map = new Map<string, ProfessorAssignment>();
    for (const a of assignments) map.set(a.planningId, a);
    return map;
  }, [assignments]);

  const filteredPlannings = useMemo(() => {
    return plannings.filter((p) => {
      if (filters.date && p.date !== filters.date) return false;
      if (filters.courseId && p.courseId !== filters.courseId) return false;
      if (filters.roomId && p.roomId !== filters.roomId) return false;
      if (filters.status && p.status !== filters.status) return false;
      if (filters.professorId) {
        const a = assignmentByPlanningId.get(p.id);
        if (!a || a.professorId !== filters.professorId) return false;
      }
      return true;
    });
  }, [plannings, filters, assignmentByPlanningId]);

  const onAssign = (planningId: string) => {
    setAssigningPlanningId(planningId);
    setSelectedProfessor('');
    setActionError('');
  };

  // Filtrer les professeurs par spécialité compatible avec le cours
  const getCompatibleProfessors = (planningId: string) => {
    const planning = plannings.find(p => p.id === planningId);
    if (!planning) return professors;
    
    return getCompatibleProfessorsForCourseId(planning.courseId);
  };

  const onUnassign = async (planningId: string) => {
    setError('');
    try {
      const assignment = assignmentByPlanningId.get(planningId);
      if (!assignment) return;

      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/assignments/${assignment.id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onConfirmAssign = async () => {
    if (!assigningPlanningId || !selectedProfessor) return;
    
    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/assignments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${state.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          planningId: Number(assigningPlanningId),
          professorId: Number(selectedProfessor),
        }),
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        if (response.status === 409) {
          setActionError(msg);
          return;
        }
        throw new Error(msg);
      }

      await refetch();
      setAssigningPlanningId(null);
      setSelectedProfessor('');
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onCancelAssign = () => {
    setAssigningPlanningId(null);
    setSelectedProfessor('');
    setActionError('');
  };

  
  const startEdit = (p: Planning) => {
    setError('');
    setActionError('');
    setEditingPlanningId(p.id);
    setEditForm({
      courseId: p.courseId,
      roomId: p.roomId,
      date: p.date,
      startTime: p.startTime,
      endTime: p.endTime,
    });
    
    // Initialiser le professeur sélectionné
    const assignment = assignmentByPlanningId.get(p.id);
    if (assignment) {
      setSelectedProfessorByPlanning((m) => ({ ...m, [p.id]: assignment.professorId }));
    } else {
      setSelectedProfessorByPlanning((m) => ({ ...m, [p.id]: '' }));
    }
  };

  const cancelEdit = () => {
    setEditingPlanningId(null);
    setEditForm({ courseId: '', roomId: '', date: '', startTime: '', endTime: '' });
    setError('');
    setActionError('');
    // Réinitialiser aussi le professeur sélectionné
    if (editingPlanningId) {
      setSelectedProfessorByPlanning((m) => {
        const newM = { ...m };
        delete newM[editingPlanningId];
        return newM;
      });
    }
  };

  const onEditPlanning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlanningId) return;
    setError('');
    setActionError('');
    setIsSavingEdit(true);
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const payload = {
        courseId: Number(editForm.courseId),
        roomId: Number(editForm.roomId),
        date: editForm.date,
        startTime: editForm.startTime,
        endTime: editForm.endTime,
      };

      let response = await fetch(`${API_BASE_URL}/api/plannings/${editingPlanningId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${state.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.status === 404) {
        response = await fetch(`${API_BASE_URL}/api/plannings/${editingPlanningId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${state.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        if (response.status === 409) {
          setError(msg);
          return;
        }
        throw new Error(`${msg}`);
      }

      // Gérer l'affectation professeur
      const professorId = selectedProfessorByPlanning[editingPlanningId];
      const currentAssignment = assignmentByPlanningId.get(editingPlanningId);

      if (professorId && !currentAssignment) {
        // Créer une nouvelle affectation
        const assignResponse = await fetch(`${API_BASE_URL}/api/assignments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${state.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            planningId: Number(editingPlanningId),
            professorId: Number(professorId),
          }),
        });

        if (!assignResponse.ok) {
          const msg = await parseErrorMessage(assignResponse);
          setError(msg || 'Erreur lors de l\'affectation du professeur');
          return;
        }
      } else if (!professorId && currentAssignment) {
        // Supprimer l'affectation existante
        const unassignResponse = await fetch(`${API_BASE_URL}/api/assignments/${currentAssignment.id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        });

        if (!unassignResponse.ok) {
          const msg = await parseErrorMessage(unassignResponse);
          setError(msg || 'Erreur lors du retrait du professeur');
          return;
        }
      } else if (professorId && currentAssignment && currentAssignment.professorId !== professorId) {
        // Mettre à jour l'affectation (supprimer et recréer)
        await fetch(`${API_BASE_URL}/api/assignments/${currentAssignment.id}`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${state.token}`,
          },
        });

        const assignResponse = await fetch(`${API_BASE_URL}/api/assignments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${state.token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            planningId: Number(editingPlanningId),
            professorId: Number(professorId),
          }),
        });

        if (!assignResponse.ok) {
          const msg = await parseErrorMessage(assignResponse);
          setError(msg || 'Erreur lors de la mise à jour du professeur');
          return;
        }
      }

      await refetch();
      setError(''); // Effacer les erreurs
      cancelEdit(); // Fermer la modale
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      setError(err?.message || 'Erreur');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const onCancelPlanning = async (planningId: string) => {
    if (!window.confirm('Voulez-vous vraiment annuler cette planification ? Le statut passera à CANCELLED.')) {
      return;
    }

    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
      if (editingPlanningId === planningId) cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onMarkToFix = async (planningId: string) => {
    if (!window.confirm('Marquer cette planification comme "À corriger" ? Elle nécessitera une correction avant d\'être réactivée.')) {
      return;
    }

    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}/mark-to-fix`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
      if (editingPlanningId === planningId) cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onMarkFixed = async (planningId: string) => {
    if (!window.confirm('Marquer cette planification comme corrigée ? Le statut repassera à PLANNED si aucun conflit de salle n\'est détecté.')) {
      return;
    }

    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}/mark-fixed`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
      if (editingPlanningId === planningId) cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onReactivatePlanning = async (planningId: string) => {
    if (!window.confirm('Voulez-vous réactiver cette planification ? Le statut repassera à PLANNED si aucun conflit de salle n\'est détecté.')) {
      return;
    }

    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}/reactivate`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
      if (editingPlanningId === planningId) cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  const onRemovePlanning = async (planningId: string) => {
    if (!window.confirm('⚠️ ATTENTION : Voulez-vous vraiment SUPPRIMER définitivement cette planification ? Cette action est irréversible et supprimera toutes les données associées (affectations, historique).')) {
      return;
    }

    setError('');
    try {
      if (!state.token) {
        setError('Non authentifié');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/plannings/${planningId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${state.token}`,
        },
      });

      if (!response.ok) {
        const msg = await parseErrorMessage(response);
        throw new Error(msg);
      }

      await refetch();
      if (editingPlanningId === planningId) cancelEdit();
    } catch (err: any) {
      setError(err?.message || 'Erreur');
    }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Planifications</h1>
        <p className="text-gray-600">Gestion des planifications</p>
      </div>

      <div className="mb-6">
        <button type="button" className="btn-primary" onClick={() => navigate('/plannings/new')}>
          Créer une planification
        </button>
      </div>

      {actionError && (
        <div className="panel p-4 mb-6">
          <div className="flex items-start justify-between gap-4">
            <div className="text-sm text-red-700">{actionError}</div>
            <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={() => setActionError('')}>
              Fermer
            </button>
          </div>
        </div>
      )}

      <div className="panel p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Liste des planifications</h2>

        <div className="mb-4 grid grid-cols-1 md:grid-cols-5 gap-3">
          <div>
            <label htmlFor="filter-date" className="block text-sm font-medium text-gray-700 mb-1">Date</label>
            <input
              id="filter-date"
              type="date"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.date}
              onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="filter-course" className="block text-sm font-medium text-gray-700 mb-1">Cours</label>
            <select
              id="filter-course"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.courseId}
              onChange={(e) => setFilters((f) => ({ ...f, courseId: e.target.value }))}
            >
              <option value="">Tous</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-room" className="block text-sm font-medium text-gray-700 mb-1">Salle</label>
            <select
              id="filter-room"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.roomId}
              onChange={(e) => setFilters((f) => ({ ...f, roomId: e.target.value }))}
            >
              <option value="">Toutes</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-professor" className="block text-sm font-medium text-gray-700 mb-1">Professeur</label>
            <select
              id="filter-professor"
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              value={filters.professorId}
              onChange={(e) => setFilters((f) => ({ ...f, professorId: e.target.value }))}
            >
              <option value="">Tous</option>
              {professors.map((p) => (
                <option key={p.id} value={p.id}>{p.lastName} {p.firstName}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filter-status" className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
            <select
              id="filter-status"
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

        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-gray-600">
                <th className="py-2">Date</th>
                <th className="py-2">Plage</th>
                <th className="py-2">Cours</th>
                <th className="py-2">Salle</th>
                <th className="py-2">Professeur</th>
                <th className="py-2">Statut</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filteredPlannings.map((p) => {
                const c = courseById.get(p.courseId);
                const r = roomById.get(p.roomId);
                const a = assignmentByPlanningId.get(p.id);
                const prof = a ? professorById.get(a.professorId) : undefined;
                return (
                  <tr key={p.id} className="border-t border-gray-100">
                    <td className="py-2 font-medium">{p.date}</td>
                    <td className="py-2">{p.startTime} - {p.endTime}</td>
                    <td className="py-2">{c ? `${c.code} — ${c.name}` : p.courseId}</td>
                    <td className="py-2">{r ? `${r.name} (${r.type})` : p.roomId}</td>
                    <td className="py-2">
                      {prof ? (
                        <div>
                          <div className="font-medium text-gray-900">{prof.lastName} {prof.firstName}</div>
                          <div className="text-xs text-gray-500">{prof.email}</div>
                        </div>
                      ) : (
                        <span className="text-gray-500">Non affecté</span>
                      )}
                    </td>
                    <td className="py-2">{mapPlanningStatusToDisplay(p.status)}</td>
                    <td className="py-2 text-right">
                      <div className="flex items-center justify-end gap-3">
                        {p.status !== 'cancelled' && (
                          <button
                            className="text-sm text-gray-700 hover:text-gray-900"
                            type="button"
                            onClick={() => startEdit(p)}
                          >
                            Modifier
                          </button>
                        )}
                        {prof ? (
                          <button
                            className="text-sm text-orange-600 hover:text-orange-700"
                            type="button"
                            onClick={() => onUnassign(p.id)}
                          >
                            Retirer
                          </button>
                        ) : (
                          <button
                            className="text-sm text-blue-600 hover:text-blue-700"
                            type="button"
                            onClick={() => onAssign(p.id)}
                          >
                            Affecter
                          </button>
                        )}
                        {p.status === 'planned' ? (
                          <button
                            className="text-sm text-orange-600 hover:text-orange-700"
                            type="button"
                            onClick={() => onCancelPlanning(p.id)}
                          >
                            Annuler
                          </button>
                        ) : p.status === 'needs_correction' ? (
                          <button
                            className="text-sm text-red-600 hover:text-red-700"
                            type="button"
                            onClick={() => onRemovePlanning(p.id)}
                          >
                            Supprimer
                          </button>
                        ) : (
                          <>
                            <button
                              className="text-sm text-green-600 hover:text-green-700"
                              type="button"
                              onClick={() => onReactivatePlanning(p.id)}
                            >
                              Réactiver
                            </button>
                            <button
                              className="text-sm text-red-600 hover:text-red-700"
                              type="button"
                              onClick={() => onRemovePlanning(p.id)}
                            >
                              Supprimer
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredPlannings.length === 0 && (
                <tr><td className="py-3 text-gray-500" colSpan={7}>Aucune planification.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 text-sm text-gray-500">
          Affectation professeur: vérifie spécialité, disponibilités et anti-chevauchement (même date).
        </div>
      </div>

      {editingPlanningId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Modifier</div>
                <div className="text-lg font-semibold text-gray-900">Planification</div>
              </div>
              <button type="button" className="text-gray-500 hover:text-gray-700" onClick={cancelEdit}>
                Fermer
              </button>
            </div>

            <form className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4" onSubmit={onEditPlanning}>
              {(error || actionError) && (
                <div className="md:col-span-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  {error || actionError}
                </div>
              )}
              <div className="md:col-span-2">
                <label htmlFor="edit-planning-course" className="block text-sm font-medium text-gray-700 mb-1">Cours</label>
                <select
                  id="edit-planning-course"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={editForm.courseId}
                  onChange={(e) => setEditForm((f) => ({ ...f, courseId: e.target.value }))}
                  required
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.code} — {c.name}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label htmlFor="edit-planning-room" className="block text-sm font-medium text-gray-700 mb-1">Salle</label>
                <select
                  id="edit-planning-room"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={editForm.roomId}
                  onChange={(e) => setEditForm((f) => ({ ...f, roomId: e.target.value }))}
                  required
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({r.type})</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-planning-date" className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  id="edit-planning-date"
                  type="date"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={editForm.date}
                  onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label htmlFor="edit-planning-start-time" className="block text-sm font-medium text-gray-700 mb-1">Heure de début</label>
                <input
                  id="edit-planning-start-time"
                  type="time"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={editForm.startTime}
                  onChange={(e) => {
                    const newStartTime = e.target.value;
                    const course = courses.find(c => c.id === editForm.courseId);
                    const newEndTime = course ? calculateEndTime(newStartTime, course.duration) : editForm.endTime;
                    setEditForm((f) => ({ ...f, startTime: newStartTime, endTime: newEndTime }));
                  }}
                  required
                />
              </div>
              <div>
                <label htmlFor="edit-planning-end-time" className="block text-sm font-medium text-gray-700 mb-1">Heure de fin (calculée)</label>
                <input
                  id="edit-planning-end-time"
                  type="time"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-50"
                  value={editForm.endTime}
                  readOnly
                  title="Calculée automatiquement selon la durée du cours"
                />
              </div>

              <div className="md:col-span-2 flex items-center justify-end gap-3">
                <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={cancelEdit}>
                  Annuler
                </button>
                <button className="btn-primary" type="submit" disabled={isSavingEdit}>
                  {isSavingEdit ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>

            {/* Supprimer la section d'affectation professeur séparée */}
          </div>
        </div>
      )}

      {assigningPlanningId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md bg-white rounded-lg shadow-xl border border-gray-200">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <div className="text-sm text-gray-500">Affecter</div>
                <div className="text-lg font-semibold text-gray-900">Professeur</div>
              </div>
              <button type="button" className="text-gray-500 hover:text-gray-700" onClick={onCancelAssign}>
                Fermer
              </button>
            </div>

            <div className="p-4">
              {actionError && (
                <div className="mb-4 text-sm text-red-600">{actionError}</div>
              )}
              
              <div className="mb-4">
                <label htmlFor="assign-professor" className="block text-sm font-medium text-gray-700 mb-1">Professeur</label>
                <select
                  id="assign-professor"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  value={selectedProfessor}
                  onChange={(e) => setSelectedProfessor(e.target.value)}
                >
                  <option value="">Sélectionner un professeur</option>
                  {getProfessorMatchesForPlanningId(assigningPlanningId).map((m) => (
                    <option key={m.professor.id} value={m.professor.id}>
                      {m.professor.lastName} {m.professor.firstName} ({m.score}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3">
                <button 
                  type="button" 
                  className="btn-primary" 
                  onClick={onConfirmAssign}
                  disabled={!selectedProfessor}
                >
                  Affecter
                </button>
                <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={onCancelAssign}>
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
