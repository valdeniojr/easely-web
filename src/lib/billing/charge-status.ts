export type ChargeStatus = "paid" | "overdue" | "due_today" | "upcoming";

export function getChargeStatus(
  paidAt: string | null,
  dueDate: string,
  today: string,
): ChargeStatus {
  if (paidAt) return "paid";
  if (dueDate < today) return "overdue";
  if (dueDate === today) return "due_today";
  return "upcoming";
}

export function getBrazilDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
