import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

export function stableUuid(value) {
  const hex = createHash("sha256").update(value).digest("hex").slice(0, 32).split("");
  hex[12] = "5";
  hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);
  const text = hex.join("");
  return `${text.slice(0, 8)}-${text.slice(8, 12)}-${text.slice(12, 16)}-${text.slice(16, 20)}-${text.slice(20)}`;
}

export function buildDemoRows({ companyId, ownerId, today, count = 12 }) {
  const firstNames = "Marina Rafael Cecília Henrique Lívia Caio Helena Murilo Beatriz André Isabela Pedro Alice Gabriel Luiza Mateus Gabriela Felipe Camila Vítor Ana Augusto Yasmin Gustavo Sofia Tiago Clara Daniel Elisa Vinícius Bruna Davi Renata Hugo Manuela Arthur Lorena Bruno Júlia Enzo Lara Samuel".split(" ");
  const surnames = "Siqueira Nogueira Barros Ribeiro Araújo Moreira Farias Paiva Freitas Almeida Antunes Prado Teixeira Sales Monteiro Coelho Nunes Rezende Lacerda Carvalho Castro Tavares Menezes".split(" ");
  const current = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() - 5 + index, 1));
    return date.toISOString().slice(0, 10);
  });
  const students = Array.from({ length: count }, (_, index) => ({
    id: stableUuid(`easely-demo/${companyId}/student/${index + 1}`),
    owner_id: ownerId,
    company_id: companyId,
    full_name: [firstNames[index % firstNames.length], surnames[(index * 7) % surnames.length], surnames[(index * 7 + 1 + index % 11) % surnames.length]].join(" "),
    email: `demo.aluno${String(index + 1).padStart(2, "0")}@example.invalid`,
    phone: `+55 11 90000${String(index + 1).padStart(4, "0")}`,
    monthly_amount_cents: 12000 + index * 500,
    due_day: 5 + (index % 24),
    active: true,
  }));
  const charges = students.flatMap((student, studentIndex) => months.map((referenceMonth, monthIndex) => {
    const [year, month] = referenceMonth.split("-").map(Number);
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    let dueDate = `${referenceMonth.slice(0, 8)}${String(Math.min(student.due_day, lastDay)).padStart(2, "0")}`;
    const state = (studentIndex + monthIndex) % 4;
    const isCurrent = referenceMonth === today.slice(0, 7) + "-01";
    if (isCurrent && state === 1) dueDate = new Date(Date.parse(`${today}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
    if (isCurrent && state === 2) dueDate = today;
    if (isCurrent && state === 3) dueDate = new Date(Date.parse(`${today}T12:00:00Z`) + 86400000).toISOString().slice(0, 10);
    const paid = state === 0;
    const amount = student.monthly_amount_cents;
    return {
      id: stableUuid(`easely-demo/${companyId}/charge/${student.id}/${referenceMonth}`),
      owner_id: ownerId,
      company_id: companyId,
      student_id: student.id,
      reference_month: referenceMonth,
      base_amount_cents: amount,
      due_date: dueDate,
      early_discount_percent: 0,
      discount_amount_cents: 0,
      amount_due_cents: amount,
      paid_at: paid ? `${dueDate}T12:00:00.000Z` : null,
      payment_method: paid ? "manual" : null,
    };
  }));
  return { students, charges };
}

function argsFrom(argv) {
  const value = (name) => argv[argv.indexOf(name) + 1];
  return { companyId: value("--company-id"), confirmed: argv.includes("--confirm-demo-data") };
}

function brazilToday(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export async function runSeed({ argv = process.argv.slice(2), env = process.env, clientFactory = createClient, today = brazilToday() } = {}) {
  const { companyId, confirmed } = argsFrom(argv);
  if (!confirmed) throw new Error("Inclua --confirm-demo-data para confirmar a inclusão de dados de demonstração.");
  if (!companyId || !/^[0-9a-f-]{36}$/i.test(companyId)) throw new Error("Informe um --company-id UUID válido.");
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) throw new Error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  const client = clientFactory(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  const { data: company, error: companyError } = await client.from("companies").select("id, owner_id").eq("id", companyId).maybeSingle();
  if (companyError || !company) throw new Error("Empresa não encontrada. Nenhum dado foi escrito.");
  const { students, charges } = buildDemoRows({ companyId, ownerId: company.owner_id, today });
  const { error: studentsError } = await client.from("students").upsert(students, { onConflict: "id" });
  if (studentsError) throw new Error(`Falha ao inserir alunos: ${studentsError.message}`);
  const { error: chargesError } = await client.from("monthly_charges").upsert(charges, { onConflict: "student_id,reference_month" });
  if (chargesError) throw new Error(`Falha ao inserir cobranças: ${chargesError.message}`);
  return { students: students.length, charges: charges.length, companyId };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  runSeed().then((result) => console.log(JSON.stringify(result))).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
