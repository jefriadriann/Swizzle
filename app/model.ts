export type Model = Record<string, number>
export const range = (start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, i) => start + i)
export const sizes = ['354 ml', '473 ml', '650 ml']
export const scenarios = ['Worst Case', 'Base Case', 'Best Case']
export const carts = ['Selis', 'Facebook']
export const groups = [
  ...sizes.map((name, i) => ({ name, col: 'CDE'[i], rows: range(7, 10) })),
  ...scenarios.map((name, i) => ({ name, col: 'CDE'[i], rows: range(17, 29) })),
  { name: 'Shared', col: 'C', rows: [34, 35, 36] },
  ...carts.map((name, i) => ({
    name,
    col: 'X' + 'CD'[i],
    rows: [...range(7, 17), ...range(23, 37)],
  })),
]
export function validate(a: Model) {
  for (const { name, col, rows } of groups)
    for (const r of rows) {
      const v = a[col + r]
      if (
        !Number.isFinite(v) ||
        v < 0 ||
        (!col.startsWith('X') &&
          (((r === 7 || r === 29) && !v) ||
            ([21, 22, 24, 25, 26, 27, 28].includes(r) && v > 1)))
      )
        return name + ' · check row ' + r
    }
  for (const c of 'CDE')
    if (Math.abs(a[c + 26] + a[c + 27] + a[c + 28] - 1) > 0.0001)
      return 'Mix must total 100% for ' + scenarios['CDE'.indexOf(c)]
  if (a.C35 + a.C36 > 1) return 'Fees exceed revenue'
  if (
    !Number.isInteger(a.C34) ||
    a.C34 < 61 ||
    a.C34 > 2900000 ||
    new Date((a.C34 - 25569) * 86400000).getUTCDate() !== 1
  )
    return 'Choose the first day of a month'
  return ''
}
const round = (n: number) => Math.floor(n + 0.5 + 1e-10)
export function forecast(a: Model, cart = 0, scenario = 1) {
  const d = (r: number) => a['CDE'[scenario] + r],
    expense = (r: number) => a['X' + 'CD'[cart] + r]
  const sum = (l: number, h: number) =>
    range(l, h).reduce((n, r) => n + expense(r), 0)
  const start = new Date((a.C34 - 25569) * 86400000)
  let cash = 0
  return range(0, 36).map((m) => {
    const date = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + m - 1, 1),
    )
    const days = m
      ? new Date(
          Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
        ).getUTCDate()
      : 0
    const weekdays = range(0, days - 1).filter(
      (i) => (date.getUTCDay() + i + 6) % 7 < 5,
    ).length
    const wd = round(weekdays * d(21)),
      we = round((days - weekdays) * d(22))
    const ramp = m < 3 ? d(23 + m) : (1 + d(23)) ** (m - 3)
    const cups =
      wd * round(d(17) * Math.min(d(18) * ramp, d(29))) +
      we * round(d(19) * Math.min(d(20) * ramp, d(29)))
    const small = Math.min(cups, round(cups * d(26))),
      medium = Math.min(cups - small, round(cups * d(27)))
    const cost = (r: number) =>
      small * a['C' + r] +
      medium * a['D' + r] +
      (cups - small - medium) * a['E' + r]
    const revenue = cost(7),
      gross = revenue - cost(8) - cost(9) - cost(10)
    const contribution = gross - revenue * a.C35 - revenue * a.C36
    const fixed = m ? sum(24, 37) : 0,
      labor = (wd + we) * expense(23)
    const profit = contribution - fixed - labor,
      net = profit - (m ? 0 : sum(7, 17))
    cash += net
    return {
      daysOpen: wd + we,
      weekdays,
      weekend: days - weekdays,
      month: m ? date.toISOString().slice(0, 7) : 'M0',
      cups,
      revenue,
      gross,
      contribution,
      fixed,
      labor,
      profit,
      net,
      cash,
      bep: !m
        ? 0
        : contribution > 0
          ? Math.ceil((fixed + labor) / (contribution / cups))
          : null,
    }
  })
}

export function laborChange(cart: number, cost: number, both: boolean): Model {
  return both
    ? { XC23: cost, XD23: cost }
    : { [cart === 0 ? 'XC23' : 'XD23']: cost }
}

export function unitContribution(a: Model, col: string) {
  return (
    a[col + 7] * (1 - a.C35 - a.C36) - a[col + 8] - a[col + 9] - a[col + 10]
  )
}
