import { kv } from "@vercel/kv";
import { promises as fs } from "fs";
import path from "path";
import type { Claim, Config, Group, PublicState } from "./types";
import { createAssignments, nameKey, normalizeName } from "./draw";

const CONFIG_KEY = "amigo:config";
const ASSIGNMENTS_KEY = "amigo:assignments";
const hasKv = Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
const DATA_FILE = process.env.VERCEL
  ? path.join("/tmp", "amigo-oculto-store.json")
  : path.join(process.cwd(), ".data", "store.json");

type StoreData = { config: Config; assignments: Record<string, string> | null; claims: Record<string, Claim> };

function claimKey(group: Group, name: string): string {
  return `amigo:claim:${group}:${nameKey(name)}`;
}

function defaultConfig(): Config {
  return { adults: [], children: [], drawn: false };
}

async function readData(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      config: parsed.config ?? defaultConfig(),
      assignments: parsed.assignments ?? null,
      claims: parsed.claims ?? {},
    };
  } catch {
    return { config: defaultConfig(), assignments: null, claims: {} };
  }
}

async function writeData(data: StoreData): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
}

export async function getConfig(): Promise<Config> {
  if (!hasKv) return (await readData()).config;
  const config = await kv.get<Config>(CONFIG_KEY);
  if (!config) return defaultConfig();
  return {
    adults: Array.isArray(config.adults) ? config.adults : [],
    children: Array.isArray(config.children) ? config.children : [],
    drawn: Boolean(config.drawn),
  };
}

function cleanNames(names: unknown): string[] {
  if (!Array.isArray(names)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of names) {
    if (typeof raw !== "string") continue;
    const name = normalizeName(raw);
    if (!name) continue;
    const key = nameKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out;
}

export async function saveConfig(adultsRaw: unknown, childrenRaw: unknown): Promise<Config> {
  const adults = cleanNames(adultsRaw);
  const children = cleanNames(childrenRaw);
  const config: Config = { adults, children, drawn: false };

  const keepForGroup = (group: Group, names: string[], claims: Record<string, Claim>) => {
    const allowed = new Set(names.map((n) => claimKey(group, n)));
    for (const key of Object.keys(claims)) {
      if (key.startsWith(`amigo:claim:${group}:`) && !allowed.has(key)) delete claims[key];
    }
  };

  if (!hasKv) {
    const data = await readData();
    keepForGroup("adults", adults, data.claims);
    keepForGroup("children", children, data.claims);
    await writeData({ config, assignments: null, claims: data.claims });
    return config;
  }

  await kv.set(CONFIG_KEY, config);
  await kv.del(ASSIGNMENTS_KEY);
  const keys: string[] = [];
  let cursor = 0;
  do {
    const [next, batch] = await kv.scan(cursor, { match: "amigo:claim:*", count: 100 });
    cursor = Number(next);
    keys.push(...batch);
  } while (cursor !== 0);
  const allowed = new Set([...adults.map((n) => claimKey("adults", n)), ...children.map((n) => claimKey("children", n))]);
  const toDelete = keys.filter((k) => !allowed.has(k));
  if (toDelete.length) await kv.del(...toDelete);
  return config;
}

export async function getPublicState(): Promise<PublicState> {
  const config = await getConfig();
  if (!hasKv) {
    const data = await readData();
    const mapGroup = (group: Group, names: string[]) =>
      names.map((name) => {
        const claim = data.claims[claimKey(group, name)];
        return { name, claimed: Boolean(claim?.email), suggestion: claim?.suggestion || "" };
      });
    return { adults: mapGroup("adults", config.adults), children: mapGroup("children", config.children), drawn: config.drawn };
  }
  const mapGroup = async (group: Group, names: string[]) => {
    const claims = await Promise.all(names.map((name) => kv.get<Claim>(claimKey(group, name))));
    return names.map((name, i) => ({ name, claimed: Boolean(claims[i]?.email), suggestion: claims[i]?.suggestion || "" }));
  };
  const [adults, children] = await Promise.all([
    mapGroup("adults", config.adults),
    mapGroup("children", config.children),
  ]);
  return { adults, children, drawn: config.drawn };
}

export async function ensureDrawn(): Promise<Record<string, string>> {
  if (!hasKv) {
    const data = await readData();
    if (data.assignments) return data.assignments;
    const config = data.config;
    if (config.adults.length < 3 || config.children.length < 3) {
      throw new Error("Cada grupo precisa ter pelo menos 3 participantes antes do sorteio.");
    }
    const assignments = { ...createAssignments(config.adults), ...createAssignments(config.children) };
    data.assignments = assignments;
    data.config = { ...config, drawn: true };
    await writeData(data);
    return assignments;
  }

  const existing = await kv.get<Record<string, string>>(ASSIGNMENTS_KEY);
  if (existing && typeof existing === "object") return existing;
  const config = await getConfig();
  if (config.adults.length < 3 || config.children.length < 3) {
    throw new Error("Cada grupo precisa ter pelo menos 3 participantes antes do sorteio.");
  }
  const assignments = { ...createAssignments(config.adults), ...createAssignments(config.children) };
  const set = await kv.setnx(ASSIGNMENTS_KEY, assignments);
  if (!set) {
    const after = await kv.get<Record<string, string>>(ASSIGNMENTS_KEY);
    if (after) return after;
  }
  await kv.set(CONFIG_KEY, { ...config, drawn: true });
  return assignments;
}

export async function getClaim(group: Group, name: string): Promise<Claim | null> {
  if (!hasKv) {
    const data = await readData();
    return data.claims[claimKey(group, name)] ?? null;
  }
  return (await kv.get<Claim>(claimKey(group, name))) ?? null;
}

export async function setClaim(group: Group, name: string, email: string): Promise<Claim | null> {
  const claim: Claim = { name: normalizeName(name), email, claimedAt: new Date().toISOString(), suggestion: "" };
  if (!hasKv) {
    const data = await readData();
    const key = claimKey(group, name);
    if (data.claims[key]) return null;
    data.claims[key] = claim;
    await writeData(data);
    return claim;
  }
  const ok = await kv.setnx(claimKey(group, name), claim);
  return ok ? claim : null;
}

export async function setSuggestion(group: Group, name: string, suggestion: string): Promise<Claim | null> {
  if (!hasKv) {
    const data = await readData();
    const key = claimKey(group, name);
    const existing = data.claims[key];
    if (!existing) return null;
    existing.suggestion = suggestion;
    await writeData(data);
    return existing;
  }
  const key = claimKey(group, name);
  const existing = await kv.get<Claim>(key);
  if (!existing) return null;
  const updated: Claim = { ...existing, suggestion };
  await kv.set(key, updated);
  return updated;
}

export function isNameInGroup(config: Config, group: Group, name: string): string | null {
  const list = group === "adults" ? config.adults : config.children;
  const key = nameKey(name);
  return list.find((n) => nameKey(n) === key) ?? null;
}
