import {blank, type Item} from './data'

const milestones = [
  ['2026-12-17', '2026-12-23', 'Draft the menu', 'Draft 5–7 smoothies. Choose the main fruit and base ingredients.'],
  ['2026-12-24', '2026-12-31', 'Test recipes & finalize the menu', 'Test at home for taste, thickness, and how filling each smoothie is. Finalize the menu, decide whether to use Swizzle, check social handles and domain availability, and finalize the slogan.'],
  ['2027-01-01', '2027-01-07', 'Finish branding & cost the menu', 'Finalize the logo, colors, cup, and cart design. Work out the first cost per cup using the tested recipes.'],
  ['2027-01-08', '2027-01-14', 'Survey vendors', 'Get at least three cart quotes. Compare fruit suppliers on price, quality, and delivery. Source cups, lids, and packaging.'],
  ['2027-01-15', '2027-01-21', 'Set prices & order the cart', 'Calculate the final price per cup, margin, break-even point, and startup budget. Choose vendors and order the cart early to allow for build time.'],
  ['2027-01-22', '2027-01-31', 'Prepare permits, routes & equipment', 'Check local street-selling rules and pick two or three spots. Prepare the blender, ice storage, and cooler. Open social accounts and post teasers.'],
  ['2027-02-01', '2027-02-07', 'Fit the cart & run a trial', 'Install the branding when the cart arrives. Run a trial with friends and family and collect feedback on taste and service speed.'],
  ['2027-02-08', '2027-02-14', 'Fix issues & prepare to open', 'Fix trial issues, practice faster service, set up QRIS payments, buy opening stock, and post countdown content.'],
  ['2027-02-15', '2027-02-15', 'Launch day', 'Start at your best spot and run a small opening promo.'],
] as const

export function launchPlan(author: string): Item[] {
  const example = {
    ...blank('resep'),
    id: 'swizzle-example-strawban-v1',
    title: 'Strawban',
    author,
    status: 'Draft',
    note: 'Example recipe for one serving.',
    steps: 'Add the milk, strawberries, banana, and ice to the blender. Blend until smooth and serve immediately.',
    ingredients: [
      {name: 'Strawberries', amount: 100, unit: 'g', note: ''},
      {name: 'Banana', amount: 80, unit: 'g', note: 'Peeled'},
      {name: 'Milk', amount: 150, unit: 'ml', note: ''},
      {name: 'Ice', amount: 70, unit: 'g', note: ''},
    ],
  }
  return [example, ...milestones.map(([startDate, deadline, title, note]) => ({
    ...blank('roadmap'),
    id: 'swizzle-launch-' + startDate,
    author,
    startDate,
    deadline,
    title,
    note,
  }))]
}
