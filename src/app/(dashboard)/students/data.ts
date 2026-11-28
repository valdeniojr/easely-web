export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  amount: number;
  dueDay: number;
  status: "overdue" | "pending" | "paid";
};

export const initialStudents: Student[] = [];

export const formatAmount = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

export const dueDateLabel = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
