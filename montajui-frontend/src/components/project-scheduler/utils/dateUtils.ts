import { addDays, isSaturday, isSunday, isWeekend } from 'date-fns';

export const isBusinessDay = (date: Date): boolean => {
    return !isWeekend(date);
};

export const addBusinessDays = (startDate: Date, days: number): Date => {
    if (days === 0) return startDate;

    let count = 0;
    let currentDate = startDate;
    const direction = days > 0 ? 1 : -1;
    const absDays = Math.abs(days);

    while (count < absDays) {
        currentDate = addDays(currentDate, direction);
        if (isBusinessDay(currentDate)) {
            count++;
        }
    }

    return currentDate;
};

export const differenceInBusinessDays = (endDate: Date, startDate: Date): number => {
    let currentDate = startDate;
    let count = 0;
    const direction = endDate > startDate ? 1 : -1;

    // Simple safety check to prevent infinite loops if dates are wildly far apart
    // though in this UI context it's unlikely.
    const maxIterations = 365 * 10;
    let iterations = 0;

    while (
        (direction === 1 ? currentDate < endDate : currentDate > endDate) &&
        iterations < maxIterations
    ) {
        currentDate = addDays(currentDate, direction);
        if (isBusinessDay(currentDate)) {
            count++;
        }
        iterations++;
    }

    return count * direction;
};
