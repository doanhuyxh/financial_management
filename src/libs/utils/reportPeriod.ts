/** Kỳ báo cáo tháng dạng `yyyy-mm` (URL `/reports/2026-11`). */
export interface IReportPeriod {
    year: number;
    month: number;
}

export function parseReportPeriod(value: string | undefined | null): IReportPeriod | null {
    const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year < 2000 || month < 1 || month > 12) return null;
    return { year, month };
}

export function toPeriodKey({ year, month }: IReportPeriod) {
    return `${year}-${String(month).padStart(2, "0")}`;
}

export function formatPeriodLabel({ year, month }: IReportPeriod) {
    return `${String(month).padStart(2, "0")}/${year}`;
}

export function reportUrl(period: IReportPeriod) {
    return `/reports/${toPeriodKey(period)}`;
}

/** Hôm nay theo giờ VN (+07:00). */
function todayVN(now = new Date()) {
    const vn = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    return { year: vn.getUTCFullYear(), month: vn.getUTCMonth() + 1, day: vn.getUTCDate() };
}

/** Tháng vừa kết thúc (tháng trước của hôm nay theo giờ VN). */
export function getPreviousMonthVN(now = new Date()): IReportPeriod {
    const { year, month } = todayVN(now);
    return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function getCurrentMonthVN(now = new Date()): IReportPeriod {
    const { year, month } = todayVN(now);
    return { year, month };
}

/** Từ ngày 1 đến 5 hằng tháng thì nhắc chốt báo cáo tháng trước. */
export function isReportReminderWindow(now = new Date()) {
    return todayVN(now).day <= 5;
}

/** Tháng đã kết thúc (có thể chốt) tính đến hôm nay theo giờ VN. */
export function isPeriodEnded(period: IReportPeriod, now = new Date()) {
    const current = getCurrentMonthVN(now);
    return period.year * 12 + period.month < current.year * 12 + current.month;
}
