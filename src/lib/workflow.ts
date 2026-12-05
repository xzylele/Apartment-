export function validMonth(value?: string): value is string {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && Number(value.slice(0, 4)) >= 1900 && Number(value.slice(0, 4)) <= 9998);
}
export function bangkokMonth() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit" }).format(new Date());
}
export function workflowHref(path: string, context: { month?: string; roomId?: string; invoiceId?: string }, anchor?: string) {
  const query = new URLSearchParams();
  if (validMonth(context.month)) query.set("month", context.month);
  if (context.roomId) query.set("roomId", context.roomId);
  if (context.invoiceId) query.set("invoiceId", context.invoiceId);
  return `${path}${query.size ? `?${query}` : ""}${anchor ? `#${anchor}` : ""}`;
}
