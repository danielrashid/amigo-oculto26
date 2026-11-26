export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function nameKey(name: string): string {
  return normalizeName(name).toLocaleLowerCase("pt-BR");
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function createAssignments(names: string[]): Record<string, string> {
  const cleaned = names.map(normalizeName).filter(Boolean);
  const unique = new Set(cleaned.map(nameKey));
  if (cleaned.length < 3) {
    throw new Error("Cada grupo precisa ter pelo menos 3 participantes.");
  }
  if (unique.size !== cleaned.length) {
    throw new Error("Há nomes duplicados no grupo.");
  }

  for (let attempt = 0; attempt < 300; attempt += 1) {
    const receivers = shuffle(cleaned);
    const ok = cleaned.every((giver, i) => nameKey(giver) !== nameKey(receivers[i]));
    if (ok) {
      return Object.fromEntries(cleaned.map((giver, i) => [nameKey(giver), receivers[i]]));
    }
  }

  const receivers = [...cleaned.slice(1), cleaned[0]];
  return Object.fromEntries(cleaned.map((giver, i) => [nameKey(giver), receivers[i]]));
}
