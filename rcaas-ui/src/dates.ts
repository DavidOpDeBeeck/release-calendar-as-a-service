export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const formatDate = (date: string, options: Intl.DateTimeFormatOptions = {weekday: 'short', day: 'numeric', month: 'short'}) =>
    new Date(`${date}T12:00`).toLocaleDateString('en-GB', options).replace(',', '');
