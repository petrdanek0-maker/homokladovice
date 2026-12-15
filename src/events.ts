export type GameEvent = {
  id: number
  title: string
  description: string
  effect: {
    type: 'money'
    amount: number
  }
}

export const gameEvents: GameEvent[] = [
  {
    id: 1,
    title: 'Sponzorovaný Pride',
    description: 'Místní podnikatel podporuje tvoji kampaň.',
    effect: { type: 'money', amount: 3 },
  },
  {
    id: 2,
    title: 'Ztracená kabelka',
    description: 'Na náměstí tě postihla nečekaná ztráta.',
    effect: { type: 'money', amount: -2 },
  },
  {
    id: 3,
    title: 'Dotace z Bruselu',
    description: 'Obec získala evropskou dotaci. A ty taky!',
    effect: { type: 'money', amount: 5 },
  },
  {
    id: 4,
    title: 'Nečekaná kontrola',
    description: 'Úředníci našli drobný nedostatek.',
    effect: { type: 'money', amount: -2 },
  },
  {
    id: 5,
    title: 'Výprodej v butiku',
    description: 'Výhodný nákup ti přinesl drobný zisk.',
    effect: { type: 'money', amount: 1 },
  },
]

export const eventSpaceIds = [
  3, 6, 9, 12, 15, 18, 21, 24, 27, 30,
]

export function isEventSpace(position: number): boolean {
  return eventSpaceIds.includes(position + 1)
}