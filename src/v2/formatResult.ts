const twoDecimals = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})
const threeDecimals = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
  useGrouping: false,
})
export function formatResult(
  value: number | null | undefined,
  kind: 'effect' | 'probability' = 'effect',
) {
  if (value == null || !Number.isFinite(value)) return '—'
  if (kind === 'probability') {
    if (value < 0 || value > 1) return '—'
    return value < 0.001 ? '< 0,001' : threeDecimals.format(value)
  }
  if (value !== 0 && (Math.abs(value) < 0.01 || Math.abs(value) >= 1e6))
    return value.toExponential(2).replace('.', ',')
  return twoDecimals.format(value)
}
