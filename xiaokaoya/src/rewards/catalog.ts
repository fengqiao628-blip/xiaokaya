import animals from '../companions/catalog.json'
import type { RewardItem, RewardPolicy } from './models'
import type { Season } from '../appearance/seasons'
import { CURRENT_REWARD_ATLAS, CURRENT_REWARD_BACKGROUND } from './art'
import { MIDAutumnDuckReading } from './midautumn-duck-reading'
import catRepair from './midautumn-cat.manifest.json'
import midautumnFour from './midautumn-four.manifest.json'
import classicalEurope from './classical-europe.manifest.json'
const seasons: Record<Season, string> = {
  spring: '春日',
  summer: '夏日',
  autumn: '秋日',
  winter: '新岁汉服',
}
export const rewardCatalog: RewardItem[] = [
  ...Object.entries(seasons).map(([season, name]) => ({
    id: `free-bg:${season}`,
    name: `${name}原有风景`,
    kind: 'background' as const,
    ready: true,
    free: true,
    description: '原有四季风景，始终免费开放。',
    image:
      season === 'spring'
        ? 'themes/spring/picnic-meadow-day.png'
        : season === 'summer'
          ? 'themes/summer/blue-coast-day.png'
          : season === 'autumn'
            ? 'themes/autumn/maple-meadow-day.png'
            : 'themes/winter/newyear-street-day.png',
    nightImage:
      season === 'spring'
        ? 'themes/spring/picnic-meadow-night.png'
        : season === 'summer'
          ? 'themes/summer/blue-coast-night.png'
          : season === 'autumn'
            ? 'themes/autumn/maple-meadow-night.png'
            : 'themes/winter/newyear-street-night.png',
  })),
  ...animals.flatMap((a) =>
    Object.entries(seasons).map(([season, name]) => ({
      id: `free:${a.id}:${season}`,
      name: `${a.name} · ${name}`,
      kind: 'outfit' as const,
      companionId: a.id,
      season: season as Season,
      ready: true,
      free: true,
      description: '原有四季装扮，始终免费开放。',
    })),
  ),
  {
    id: 'pajamas-duck-v1',
    name: '阿鸭 · 星星睡衣',
    kind: 'outfit',
    companionId: 'duck',
    ready: true,
    recommended: 'moon-bedroom-v1',
    pool: ['pass'],
    description: '蓝色星星睡衣与软帽，阅读、休息和庆祝都有完整动作。',
    atlas: CURRENT_REWARD_ATLAS,
  },
  {
    id: 'moon-bedroom-v1',
    name: '月光卧室',
    kind: 'background',
    ready: true,
    pool: ['pass'],
    image: CURRENT_REWARD_BACKGROUND,
    imagePosition: '100% 50%',
    description: '窗边月光与温暖的小卧室，七位伙伴都能使用。',
  },
  {
    id: 'midautumn-rabbit-v2',
    name: '糯糯 · 中秋赏月 · 玉兔捣药',
    shortName: '糯糯 · 玉兔捣药',
    series: '中秋赏月',
    tierLabel: '节日特别服装',
    kind: 'outfit',
    companionId: 'rabbit',
    ready: true,
    special: true,
    recommended: 'free-bg:autumn',
    description:
      '桂花头饰与淡紫中秋汉服。主页轻轻捣药，学习时坐姿翻书，休息时靠着软垫小憩，结束时双手合拢鼓掌。',
    atlas: {
      path: 'rewards/midautumn/midautumn-rabbit-v2.png',
      width: 4096,
      height: 2048,
      columns: 8,
      rows: 4,
      framesPerState: 8,
      duration: 3.2,
    },
  },
  {
    id: 'midautumn-duck-v2',
    name: '阿鸭 · 中秋赏月 · 捧月饼',
    shortName: '阿鸭 · 捧月饼',
    series: '中秋赏月',
    tierLabel: '节日特别服装',
    kind: 'outfit',
    companionId: 'duck',
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:autumn',
    description:
      '捧一枚月饼，陪你慢慢学。学习时亲手捏起书页、带过书脊并压平；休息时全程闭眼，完成后双翅鼓掌。',
    studyAtlas: MIDAutumnDuckReading,
    restFrames: [2, 3, 4, 5, 5, 4, 3, 2],
    atlas: {
      path: 'rewards/midautumn/midautumn-duck-v2.png',
      width: 4096,
      height: 2048,
      columns: 8,
      rows: 4,
      framesPerState: 8,
      duration: 3.2,
    },
  },
  {
    id: 'midautumn-cat-naitang-v2',
    name: '奶糖 · 中秋赏月 · 玉兔花灯',
    shortName: '奶糖 · 玉兔花灯',
    series: '中秋赏月',
    tierLabel: '节日特别服装',
    kind: 'outfit',
    companionId: 'cat',
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:autumn',
    description:
      '提起玉兔花灯，看看花灯并笑眼展示。学习时亲手把右页翻过书脊并在左侧压平，休息全程闭眼，结束双爪鼓掌。',
    stateAtlases: catRepair.states,
    atlas: {
      path: 'rewards/midautumn/midautumn-cat-naitang-v2.png',
      width: 4096,
      height: 2048,
      columns: 8,
      rows: 4,
      framesPerState: 8,
      duration: 3.2,
    },
  },
  ...midautumnFour.characters.map((character) => ({
    id: `midautumn-${character.id}-v1`,
    name: `${character.name} · 中秋赏月 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '中秋赏月',
    tierLabel: '节日特别服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:autumn',
    description:
      {
        bear: '打开桂香食盒，展示两块小月饼。学习时亲手翻书，保留小帽闭眼休息，放下食盒后双爪鼓掌。',
        dog: '提起玉兔灯，耳朵、尾巴与流苏轻轻动。学习时亲手翻书，保留小帽闭眼休息，放下兔灯后双爪鼓掌。',
        pig: '抬起茶杯，轻轻吹凉桂花茶。学习时亲手翻书，保留发梳闭眼休息，放下茶杯后双爪鼓掌。',
        panda:
          '移开竹影团扇，探头笑一笑。学习时亲手翻书，软垫上闭眼休息，放下团扇后双爪鼓掌；笑眼也保留黑眼圈。',
      }[character.id] ?? '',
    stateAtlases: character.states,
  })),
  ...classicalEurope.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 古典欧洲 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '古典欧洲',
    tierLabel: '主题典藏服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 300,
    recommended: 'free-bg:spring',
    description:
      {
        duck: '羽饰礼帽与鸢尾旗帜，轻抬旗帜向你致意。',
        cat: '蔷薇礼帽与层叠裙摆，抬起蕾丝阳伞轻转伞柄。',
        bear: '金冠、绒边披风与佩剑，轻提佩剑示礼。',
        rabbit: '花饰蕾丝软帽与绣花裙，举起原有花束轻轻闻花。',
        dog: '高礼帽、单片眼镜与格纹披肩，抬爪扶镜再低头看书。',
        pig: '草莓软帽与蔷薇裙，向你展示精致甜点架。',
        panda: '紫金礼服与怀表，递出茶托微微躬身；笑眼仍保留黑眼圈。',
      }[character.id] + ' 学习亲手翻书，休息闭眼小憩，完成后双爪鼓掌。',
    stateAtlases: character.states,
  })),
  ...['圣诞', '现代新年', '中秋', '端午', '万圣节', '睡衣', '童话', '学者纪念'].flatMap(
    (theme, i) =>
      animals
        .filter((a) => theme !== '睡衣' || a.id !== 'duck')
        .map((a) => ({
          id: `coming-${i}-${a.id}`,
          name: `${a.name} · ${theme}`,
          kind: 'outfit' as const,
          companionId: a.id,
          ready: false,
          special: i !== 5,
          recommended:
            i === 3
              ? 'dragon-river-v1'
              : i === 5
                ? 'moon-bedroom-v1'
                : i === 6
                  ? 'fairy-garden-v1'
                  : undefined,
          pool: i === 7 ? ['scholar' as const] : i === 6 ? ['pass' as const] : undefined,
          description: '完整单角色动画素材准备中，上线后可永久兑换。',
        })),
  ),
  ...[
    { id: 'dragon-river-v1', name: '河畔龙舟' },
    { id: 'fairy-garden-v1', name: '童话花园' },
    { id: 'alice-tea-v1', name: '午后茶会' },
    { id: 'aladdin-court-v1', name: '星夜庭院' },
    { id: 'graduation-hall-v1', name: '星光毕业礼堂', pool: ['graduation' as const] },
    { id: 'laurel-study-v1', name: '桂冠书房', pool: ['laurel' as const] },
  ].map((x) => ({
    ...x,
    kind: 'background' as const,
    ready: false,
    description: '独立场景素材准备中，领取资格会一直保留。',
  })),
]
export const rewardItem = (id: string | null | undefined) => rewardCatalog.find((x) => x.id === id)
export const itemPrice = (item: RewardItem, p: RewardPolicy) =>
  item.free
    ? 0
    : item.price !== undefined
      ? item.price
      : item.kind === 'background'
        ? p.backgroundPrice
        : item.special
          ? p.specialPrice
          : p.regularPrice
export const ownsItem = (id: string, owned: { itemId: string }[]) =>
  Boolean(rewardItem(id)?.free || owned.some((x) => x.itemId === id))
