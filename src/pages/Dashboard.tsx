import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../config';
import type { Planning } from '../types';
import { mapApiStatusToFrontend } from '../utils/apiMappings';

type ApiPlanningStatus = 'planned' | 'cancelled' | 'needs_correction' | 'PLANNED' | 'CANCELLED' | 'TO_FIX';

type ApiPlanningRow = {
  id: number;
  course_id: number;
  course_name: string;
  course_code: string;
  room_id: number;
  room_name: string;
  day_date: string;
  start_time: string;
  end_time: string;
  status: ApiPlanningStatus;
  professor_first_name?: string | null;
  professor_last_name?: string | null;
};

export function Dashboard() {
  const navigate = useNavigate();
  const { state } = useAuth();

  const [coursesCount, setCoursesCount] = useState(0);
  const [roomsCount, setRoomsCount] = useState(0);
  const [professorsCount, setProfessorsCount] = useState(0);
  const [weeklyPlannings, setWeeklyPlannings] = useState<Planning[]>([]);
  const [todayPlannings, setTodayPlannings] = useState<ApiPlanningRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!state.token) return;

    const loadData = async () => {
      setLoadError(null);
      try {
        const headers = {
          Authorization: `Bearer ${state.token}`,
          'Content-Type': 'application/json',
        };

        const today = new Date().toISOString().slice(0, 10);

        const [coursesRes, roomsRes, professorsRes, planningsRes, todayRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/courses`, { headers }),
          fetch(`${API_BASE_URL}/api/rooms`, { headers }),
          fetch(`${API_BASE_URL}/api/professors`, { headers }),
          fetch(`${API_BASE_URL}/api/plannings?include_cancelled=true`, { headers }),
          fetch(`${API_BASE_URL}/api/plannings?date=${today}`, { headers }),
        ]);

        if (coursesRes.ok) {
          const courses = await coursesRes.json();
          setCoursesCount(courses.filter((c: any) => !c.is_archived).length);
        }

        if (roomsRes.ok) {
          const rooms = await roomsRes.json();
          setRoomsCount(rooms.filter((r: any) => !r.is_archived).length);
        }

        if (professorsRes.ok) {
          const professors = await professorsRes.json();
          setProfessorsCount(professors.filter((p: any) => !p.is_archived).length);
        }

        if (planningsRes.ok) {
          const plannings = await planningsRes.json();
          const start = new Date();
          start.setHours(0, 0, 0, 0);
          const end = new Date(start);
          end.setDate(start.getDate() + 6);
          end.setHours(23, 59, 59, 999);

          const windowRows = plannings.filter((p: any) => {
            const d = new Date(String(p.day_date).slice(0, 10) + 'T00:00:00');
            return start <= d && d <= end;
          });

          setWeeklyPlannings(windowRows.map((p: any) => ({
            id: String(p.id),
            courseId: String(p.course_id),
            roomId: String(p.room_id),
            date: p.day_date,
            startTime: p.start_time,
            endTime: p.end_time,
            status: mapApiStatusToFrontend(p.status),
            createdAt: p.created_at,
            updatedAt: p.created_at,
          })));
        }

        if (todayRes.ok) {
          const rows = (await todayRes.json()) as ApiPlanningRow[];
          setTodayPlannings(
            rows
              .slice()
              .sort((a: any, b: any) => {
                const aKey = `${String(a.day_date).slice(0, 10)}T${a.start_time}`;
                const bKey = `${String(b.day_date).slice(0, 10)}T${b.start_time}`;
                return aKey.localeCompare(bKey);
              })
          );
        } else {
          setTodayPlannings([]);
        }
      } catch (err) {
        console.error('Erreur chargement dashboard:', err);
        setLoadError("Impossible de charger les données du tableau de bord. Réessayez plus tard.");
      }
    };

    loadData();
  }, [state.token]);

  const weeklyByStatus = useMemo(() => {
    const acc = { planned: 0, needs_correction: 0, cancelled: 0 };
    for (const p of weeklyPlannings) {
      if (p.status === 'needs_correction') acc.needs_correction += 1;
      else if (p.status === 'cancelled') acc.cancelled += 1;
      else acc.planned += 1;
    }
    return acc;
  }, [weeklyPlannings]);

  const next7DaysLabel = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const fmt = (d: Date) => d.toLocaleDateString('fr-CA');
    return `${fmt(start)} → ${fmt(end)}`;
  }, []);

  const todayUi = useMemo(() => {
    return todayPlannings.map((p) => {
      const status = mapApiStatusToFrontend(p.status);
      const professorName = p.professor_first_name && p.professor_last_name ? `${p.professor_first_name} ${p.professor_last_name}` : '';
      return {
        id: String(p.id),
        startTime: p.start_time,
        endTime: p.end_time,
        courseCode: p.course_code,
        courseName: p.course_name,
        roomName: p.room_name,
        professorName,
        status,
      };
    });
  }, [todayPlannings]);

  const todayInsights = useMemo(() => {
    const total = todayUi.length;
    const unassigned = todayUi.filter((p) => !p.professorName && p.status !== 'cancelled').length;
    const toFix = todayUi.filter((p) => p.status === 'needs_correction').length;
    const cancelled = todayUi.filter((p) => p.status === 'cancelled').length;
    const planned = todayUi.filter((p) => p.status === 'planned').length;
    const coverage = total > 0 ? Math.round(((total - unassigned) / total) * 100) : 0;
    return { total, unassigned, toFix, cancelled, planned, coverage };
  }, [todayUi]);

  const nextSession = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const upcoming = todayUi
      .filter((p) => p.status !== 'cancelled')
      .map((p) => ({
        ...p,
        startIso: `${today}T${p.startTime}`,
      }))
      .filter((p) => {
        const d = new Date(p.startIso);
        return d.getTime() >= now.getTime() - 5 * 60 * 1000;
      })
      .sort((a, b) => a.startIso.localeCompare(b.startIso));
    return upcoming[0] ?? null;
  }, [todayUi]);

  if (state.user?.role === 'admin') {
    return (
      <div>
        <div className="mb-8 animate-fade-in">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Dashboard Admin</h1>
          <p className="text-gray-600">Accédez aux fonctionnalités d’administration du portail.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="panel p-6 card-hover animate-slide-up">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Gestion des utilisateurs</h2>
            <p className="text-gray-600 mb-4">Créer, archiver, et attribuer les rôles Admin / RA.</p>
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate('/users')}
            >
              Ouvrir
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
        {loadError && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {loadError}
          </div>
        )}
        <div className="mb-6 animate-fade-in">
          <div className="panel p-6 card-hover">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <h1 className="text-4xl font-bold text-gray-900 mb-2">Tableau de bord</h1>
                <div className="text-gray-600">Focus du jour + signaux faibles + actions rapides.</div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-400/20">Cours: {coursesCount}</span>
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-400/20">Salles: {roomsCount}</span>
                  <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 ring-1 ring-gray-400/20">Profs: {professorsCount}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full md:w-auto">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => navigate('/plannings/new')}
                >
                  Créer une séance
                </button>
                <button
                  type="button"
                  className="gradient-cite-purple hover:opacity-90 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                  onClick={() => navigate('/calendar')}
                >
                  Calendrier
                </button>
                <button
                  type="button"
                  className="gradient-cite-green hover:opacity-90 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
                  onClick={() => navigate('/plannings')}
                >
                  Planifications
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="panel p-6 card-hover lg:col-span-2 animate-slide-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Aujourd’hui</h2>
                <div className="mt-1 text-sm text-gray-600">Séances du jour</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500">Couverture d’affectation</div>
                <div className="mt-1 text-sm font-semibold text-gray-900">{todayInsights.coverage}%</div>
                <div className="mt-2 h-2 w-40 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-2 rounded-full gradient-cite-blue"
                    style={{ width: `${todayInsights.coverage}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-5">
              {todayUi.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-10 text-center">
                  <div className="text-sm text-gray-600">Aucune séance aujourd’hui.</div>
                </div>
              ) : (
                <div className="space-y-3">
                  {todayUi.map((p) => {
                    const badge =
                      p.status === 'planned'
                        ? 'bg-green-50 text-green-700 ring-1 ring-green-600/20'
                        : p.status === 'cancelled'
                          ? 'bg-gray-100 text-gray-700 ring-1 ring-gray-400/30'
                          : 'bg-orange-50 text-orange-700 ring-1 ring-orange-600/20';
                    const statusLabel =
                      p.status === 'planned' ? 'Planifié' : p.status === 'cancelled' ? 'Annulé' : 'À corriger';

                    return (
                      <div key={p.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                          <div className="flex items-start gap-4">
                            <div className="min-w-[110px]">
                              <div className="text-sm font-semibold text-gray-900">{p.startTime} - {p.endTime}</div>
                              <div className={`mt-1 inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${badge}`}>{statusLabel}</div>
                            </div>

                            <div>
                              <div className="text-sm font-semibold text-gray-900">{p.courseCode} — {p.courseName}</div>
                              <div className="mt-1 text-sm text-gray-600">Salle: {p.roomName}</div>
                              <div className="mt-1 text-sm text-gray-600">Prof: {p.professorName || 'Non affecté'}</div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              className="text-sm text-gray-700 hover:text-gray-900"
                              onClick={() => navigate('/calendar')}
                            >
                              Voir
                            </button>
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => navigate('/calendar')}
                            >
                              Affecter
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="panel p-6 card-hover">
              <h2 className="text-xl font-semibold text-gray-900">Insights</h2>
              <div className="mt-1 text-sm text-gray-600">Signaux pour agir vite</div>

              <div className="mt-5 grid grid-cols-1 gap-3">
                <button
                  type="button"
                  className="w-full rounded-xl border border-gray-200 bg-white p-4 text-left hover:bg-gray-50 transition-colors"
                  onClick={() => navigate('/calendar')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">À affecter</div>
                      <div className="mt-1 text-xs text-gray-600">Séances sans professeur (hors annulées)</div>
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{todayInsights.unassigned}</div>
                  </div>
                </button>

                <button
                  type="button"
                  className="w-full rounded-xl border border-gray-200 bg-white p-4 text-left hover:bg-gray-50 transition-colors"
                  onClick={() => navigate('/plannings')}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">À corriger</div>
                      <div className="mt-1 text-xs text-gray-600">Statut TO_FIX / needs_correction</div>
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{todayInsights.toFix}</div>
                  </div>
                </button>

                <div className="w-full rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-semibold text-gray-900">Annulées</div>
                      <div className="mt-1 text-xs text-gray-600">Aujourd’hui</div>
                    </div>
                    <div className="text-2xl font-bold text-gray-900">{todayInsights.cancelled}</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="panel p-6 card-hover">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Prochaine séance</h2>
                  <div className="mt-1 text-sm text-gray-600">À partir de maintenant</div>
                </div>
                <div className="text-xs text-gray-500">{next7DaysLabel}</div>
              </div>

              <div className="mt-5">
                {!nextSession ? (
                  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-8 text-center">
                    <div className="text-sm text-gray-600">Aucune séance à venir aujourd’hui.</div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-gray-200 bg-white p-4">
                    <div className="text-sm font-semibold text-gray-900">{nextSession.startTime} - {nextSession.endTime}</div>
                    <div className="mt-1 text-sm text-gray-700">{nextSession.courseCode} — {nextSession.courseName}</div>
                    <div className="mt-1 text-sm text-gray-600">Salle: {nextSession.roomName}</div>
                    <div className="mt-1 text-sm text-gray-600">Prof: {nextSession.professorName || 'Non affecté'}</div>
                    <div className="mt-4 flex items-center gap-2">
                      <button type="button" className="btn-primary" onClick={() => navigate('/calendar')}>Ouvrir</button>
                      <button type="button" className="text-sm text-gray-700 hover:text-gray-900" onClick={() => navigate('/plannings')}>Détails</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="panel p-6 card-hover">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-gray-900">7 prochains jours</div>
                  <div className="mt-1 text-xs text-gray-600">{weeklyByStatus.planned} planifiées · {weeklyByStatus.needs_correction} à corriger · {weeklyByStatus.cancelled} annulées</div>
                </div>
                <div className="text-2xl font-bold text-gray-900">{weeklyPlannings.length}</div>
              </div>
            </div>
          </div>
        </div>

    </div>
  );
}
