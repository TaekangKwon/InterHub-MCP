/**
 * id または label のどちらで指定されても対応する id を解決する（MCP フィルタの id/label 双方許容の土台）。
 * id 完全一致を優先し、無ければ label 完全一致で解決する。どちらにも該当しなければ undefined。
 */
export function resolveId(
  entries: ReadonlyArray<{ id: string; label: string }>,
  idOrLabel: string,
): string | undefined {
  const byId = entries.find((e) => e.id === idOrLabel);
  if (byId) return byId.id;
  const byLabel = entries.find((e) => e.label === idOrLabel);
  return byLabel?.id;
}
