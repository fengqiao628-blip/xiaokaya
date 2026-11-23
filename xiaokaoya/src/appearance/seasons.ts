export type Season = 'spring' | 'summer' | 'autumn' | 'winter'
export const seasonDetails = {
  spring: { label: '春·新芽', branch: './themes/spring/peach-branch.png' },
  summer: { label: '夏·海风', branch: './themes/summer/leafy-branch.png' },
  autumn: { label: '秋·暖枫', branch: './themes/autumn/maple-branch.png' },
  winter: { label: '冬·新岁', branch: '' },
} as const
