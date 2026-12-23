export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions = {weekday: 'short', day: 'numeric', month: 'short'}) =>
    new Date(`${date}T12:00`).toLocaleDateString('en-GB', options).replace(',', '');

const DAY = 24 * 60 * 60 * 1000;

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

export const addDays = (date: string, days: number) => {
    const later = new Date(Date.parse(date) + days * DAY);
    return later.getUTCFullYear() <= 9999 ? later.toISOString().slice(0, 10) : undefined;
};
