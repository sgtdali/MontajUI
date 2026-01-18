export const months = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
export const yearsArray = Array.from({ length: 21 }, (_, i) => 2020 + i);

export const getDaysInMonth = (year: number, month: number) => {
    const days = [];
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // Adjust for Monday start (0: Sun, 1: Mon, ..., 6: Sat -> 1: Mon, ..., 6: Sat, 0: Sun)
    const emptyCells = firstDay === 0 ? 6 : firstDay - 1;

    for (let i = 0; i < emptyCells; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return days;
};

export const parseTurkishDate = (s: string) => {
    const parts = s.split('.');
    if (parts.length !== 3) return new Date();
    const [d, m, y] = parts.map(Number);
    return new Date(y, m - 1, d);
};

export const formatTurkishDate = (d: Date) => {
    return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
};

export const generateTimelineDates = (fromDate: string, toDate: string) => {
    const result = [];
    const start = new Date(fromDate);
    const end = new Date(toDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || start >= end) {
        return [];
    }

    const current = new Date(start);
    let count = 0;
    while (current <= end && count < 365) {
        result.push({
            day: current.getDate(),
            month: current.toLocaleString('tr-TR', { month: 'short' }),
            fullDate: new Date(current)
        });
        current.setDate(current.getDate() + 1);
        count++;
    }
    return result;
};

export const addWorkingDays = (startDate: Date, days: number) => {
    let result = new Date(startDate);
    let count = 0;

    // If days is 1, it means the task is just 1 day (the start date itself if it's a working day)
    // Adjusting for the logic where we want 'days' total working days including the start
    let remaining = days;

    // If start is weekend, move to next Mon
    if (result.getDay() === 0) result.setDate(result.getDate() + 1);
    else if (result.getDay() === 6) result.setDate(result.getDate() + 2);

    while (remaining > 1) {
        result.setDate(result.getDate() + 1);
        if (result.getDay() !== 0 && result.getDay() !== 6) {
            remaining--;
        }
    }
    return result;
};

export const getWorkingDaysCount = (startDate: Date, endDate: Date) => {
    if (startDate > endDate) return 0;

    let count = 0;
    let current = new Date(startDate);
    while (current <= endDate) {
        const day = current.getDay();
        if (day !== 0 && day !== 6) {
            count++;
        }
        current.setDate(current.getDate() + 1);
    }
    return count;
};
