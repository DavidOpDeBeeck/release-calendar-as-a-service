export class YearMonth {

    private static monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December"
    ];

    static parseDate(date: Date): YearMonth {
        return new YearMonth(date.getFullYear(), date.getMonth() + 1);
    }

    static of(date: string): YearMonth {
        return new YearMonth(Number(date.slice(0, 4)), Number(date.slice(5, 7)));
    }

    constructor(public year: number,
                public month: number) {
    }

    previous(): YearMonth {
        return this.month === 1
            ? new YearMonth(this.year - 1, 12)
            : new YearMonth(this.year, this.month - 1)
    }

    next(): YearMonth {
        return this.month === 12
            ? new YearMonth(this.year + 1, 1)
            : new YearMonth(this.year, this.month + 1)
    }

    plus(months: number): YearMonth {
        const all = this.year * 12 + this.month - 1 + months;
        return new YearMonth(Math.floor(all / 12), all % 12 + 1);
    }

    firstDay(): string {
        return `${this.year}-${`${this.month}`.padStart(2, '0')}-01`;
    }

    length(): number {
        return new Date(this.year, this.month, 0).getDate();
    }

    getMonthName() {
        return YearMonth.monthNames[this.month - 1];
    }

    toFormattedString(): string {
        return `${this.year}-${this.month}`;
    }
}