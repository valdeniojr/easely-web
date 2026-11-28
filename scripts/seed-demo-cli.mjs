import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDemoRows } from "./seed-demo-data.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const cli = join(root, "node_modules", "supabase", "dist", "supabase.js");
function query(args) {
  return execFileSync(process.execPath, [cli, "db", "query", "--remote", ...args], {
    cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"]
  });
}

function main() {
  const args = process.argv.slice(2);
  const index = args.indexOf("--company-id");
  const id = args[index + 1];
  if (index >= 0 && !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id ?? "")) {
    throw new Error("Informe um UUID válido em --company-id.");
  }
  const where = index >= 0 ? "where id = '" + id + "'" : "";
  const { rows } = JSON.parse(query(["--read-only", "-o", "json",
    "select id, owner_id, name from public.companies " + where + " order by id limit 2"]));
  if (rows?.length !== 1) throw new Error("Escolha uma empresa existente com --company-id UUID.");
  const [company] = rows;
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());
  const countIndex = args.indexOf("--count");
  const count = countIndex < 0 ? 12 : Number(args[countIndex + 1]);
  if (!Number.isInteger(count) || count < 1 || count > 100) throw new Error("--count deve estar entre 1 e 100.");
  const { students, charges } = buildDemoRows({companyId: company.id, ownerId: company.owner_id, today, count});
  console.log(company.name + " (" + company.id + "): " + students.length + " alunos e " + charges.length + " cobranças de demonstração.");
  if (!args.includes("--confirm-demo-data")) { console.log("Prévia concluída. Use --confirm-demo-data para gravar."); return; }
  if (index < 0) throw new Error("Para gravar, informe --company-id com o UUID mostrado na prévia.");

  function insert(table, records) {
    const columns = Object.keys(records[0]).join(", ");
    const json = JSON.stringify(records).replaceAll("'", "''");
    const conflict = table === "students"
      ? "on conflict (id) do update set full_name = excluded.full_name where students.company_id = excluded.company_id and students.owner_id = excluded.owner_id and students.email = excluded.email and students.full_name ~ '^DEMO - Aluno [0-9]+$'"
      : "on conflict do nothing";
    return "insert into public." + table + " (" + columns + ") select " + columns +
      " from jsonb_populate_recordset(null::public." + table + ", '" + json + "'::jsonb) where true " + conflict + ";";
  }
  const dir = mkdtempSync(join(tmpdir(), "easely-demo-"));
  try {
    const file = join(dir, "seed.sql");
    writeFileSync(file, "do $demo$ begin\n" + insert("students", students) + "\n" +
      insert("monthly_charges", charges) + "\nend; $demo$;");
    query(["--yes", "--file", file]);
    console.log("Dados de demonstração gravados. Registros existentes foram preservados.");
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
}
try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
