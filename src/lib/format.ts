// Shared Thai formats for money and calendar dates.
// Dates in the database are plain YYYY-MM-DD days in Bangkok, so they are read at Bangkok
// midnight and formatted in Asia/Bangkok: the day never shifts with the server's time zone.

const TZ = "Asia/Bangkok";

const moneyFormat = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 2 });
const moneyExactFormat = new Intl.NumberFormat("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateShortFormat = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: TZ });
const dateFormat = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const dateLongFormat = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const monthFormat = new Intl.DateTimeFormat("th-TH", { month: "long", year: "numeric", timeZone: TZ });

const bangkokDay = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00+07:00`);

/** ฿12,345.5 — up to 2 decimals. For lists, totals and summaries. */
export const formatMoney = (value: number | string) => `฿${moneyFormat.format(Number(value))}`;

/** ฿12,345.50 — always 2 decimals. For invoices, receipts and reports. */
export const formatMoneyExact = (value: number | string) => `฿${moneyExactFormat.format(Number(value))}`;

/** 10 ส.ค. 69 — compact, for dense rows and cards. */
export const formatDateShort = (value: string) => dateShortFormat.format(bangkokDay(value));

/** 10 ส.ค. 2569 */
export const formatDate = (value: string) => dateFormat.format(bangkokDay(value));

/** 10 สิงหาคม 2569 — for printed documents. */
export const formatDateLong = (value: string) => dateLongFormat.format(bangkokDay(value));

const dateTimeFormat = new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** 10 ส.ค. 2569 for a timestamp (paid_at, created_at), taken on Bangkok's calendar. */
export const formatTimestampDate = (value: string | Date) => dateFormat.format(new Date(value));

/** 10 ส.ค. 2569 14:05 for a timestamp, in Bangkok time. */
export const formatDateTime = (value: string | Date) => dateTimeFormat.format(new Date(value));

/** สิงหาคม 2569 — a billing or reading month (any day of the month works). */
export const formatMonth = (value: string) => monthFormat.format(bangkokDay(`${value.slice(0, 7)}-01`));
