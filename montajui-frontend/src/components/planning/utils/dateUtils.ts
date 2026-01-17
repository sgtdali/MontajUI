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
