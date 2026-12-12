/** Vérifie qu’un INSERT SQLite a autant de valeurs que de colonnes listées. */

export function countSqlCsv(list: string): number {
  return list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean).length;
}

/**
 * Retourne un message si `INSERT INTO t (a,b) VALUES (?,?,?)` est mal formé.
 * Ignore les INSERT sans liste de colonnes ou dont le tuple est interpolé plus tard.
 */
export function describeInsertMismatch(sql: string): string | null {
  const m = sql.match(
    /INSERT(?:\s+OR\s+REPLACE|\s+OR\s+IGNORE)?\s+INTO\s+(\w+)\s*\(([^)]*)\)\s*VALUES\s*/i,
  );
  if (!m) return null;
  const table = m[1];
  const ncols = countSqlCsv(m[2]);
  const rest = sql.slice((m.index ?? 0) + m[0].length).trimStart();
  if (!rest.startsWith('(')) return null;
  let depth = 0;
  let end = 0;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (c === '(') depth += 1;
    else if (c === ')') {
      depth -= 1;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 2) return null;
  const nvals = countSqlCsv(rest.slice(1, end - 1));
  if (ncols === nvals) return null;
  return `Table ${table} : ${nvals} valeurs pour ${ncols} colonnes`;
}
