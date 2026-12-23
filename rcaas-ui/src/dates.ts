export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const DAY: Intl.DateTimeFormatOptions = {weekday: 'short', day: 'numeric', month: 'short'};
const inAnotherYear = (date: string) => Number(date.slice(0, 4)) !== new Date().getFullYear();

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions = inAnotherYear(date) ? {...DAY, year: 'numeric'} : DAY) =>
    new Date(`${date}T12:00`).toLocaleDateString('en-GB', options).replace(',', '');

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5);

export const addDays = (date: string, days: number) => {
    const later = new Date(Date.parse(date) + days * 864e5);
    return later.getUTCFullYear() <= 9999 ? later.toISOString().slice(0, 10) : undefined;
};
