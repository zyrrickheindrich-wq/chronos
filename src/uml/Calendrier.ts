import { CalendarEvent, CalendarFilters } from '../types';
import { dataStore } from '../services/dataStore';
import { calendarService } from '../services/calendarService';

export class Calendrier {
  lireDonnees(): void {
    dataStore.ensureSeeded();
  }

  recupererPlanning(filters: CalendarFilters = {}): CalendarEvent[] {
    this.lireDonnees();
    return calendarService.listEvents(filters);
  }
}
