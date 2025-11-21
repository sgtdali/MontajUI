import { addDays, isWeekend, isSameDay, subDays, getDay, parseISO } from 'date-fns';
import { WorkCalendar } from './types';

export class CalendarUtils {
    private static defaultCalendar: WorkCalendar = {
        id: 'default',
        isDefault: true,
        weekdays: [1, 2, 3, 4, 5], // Mon-Fri
        holidays: []
    };

    static isWorkingDay(date: Date, calendar: WorkCalendar = this.defaultCalendar): boolean {
        const dayOfWeek = getDay(date);
        // Check if it's a working weekday
        if (!calendar.weekdays.includes(dayOfWeek)) {
            return false;
        }
        // Check holidays
        const dateString = date.toISOString().split('T')[0];
        if (calendar.holidays.some(h => h === dateString)) { // Simple string match for now
            return false;
        }
        return true;
    }

    static addWorkingDays(date: Date, days: number, calendar: WorkCalendar = this.defaultCalendar): Date {
        if (days === 0) return date;

        let currentDate = new Date(date);
        let daysAdded = 0;
        const direction = days > 0 ? 1 : -1;
        const absDays = Math.abs(days);

        // If starting on a non-working day, move to next working day first?
        // Standard practice: 
        // If adding positive days: move to next working day, then add.
        // If subtracting: move to prev working day?
        // For now, let's just step day by day.

        while (daysAdded < absDays) {
            currentDate = addDays(currentDate, direction);
            if (this.isWorkingDay(currentDate, calendar)) {
                daysAdded++;
            }
        }

        return currentDate;
    }

    static differenceInWorkingDays(end: Date, start: Date, calendar: WorkCalendar = this.defaultCalendar): number {
        let currentDate = new Date(start);
        let workingDays = 0;
        const direction = end > start ? 1 : -1;

        // Simple iteration (not efficient for large ranges but safe)
        while (!isSameDay(currentDate, end)) {
            currentDate = addDays(currentDate, direction);
            if (this.isWorkingDay(currentDate, calendar)) {
                workingDays++;
            }
        }

        return workingDays * direction; // Return negative if end < start
    }

    static getNextWorkingDay(date: Date, calendar: WorkCalendar = this.defaultCalendar): Date {
        let currentDate = new Date(date);
        while (!this.isWorkingDay(currentDate, calendar)) {
            currentDate = addDays(currentDate, 1);
        }
        return currentDate;
    }

    static getPreviousWorkingDay(date: Date, calendar: WorkCalendar = this.defaultCalendar): Date {
        let currentDate = new Date(date);
        while (!this.isWorkingDay(currentDate, calendar)) {
            currentDate = subDays(currentDate, 1);
        }
        return currentDate;
    }
}
