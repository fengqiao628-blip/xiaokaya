import animals from '../companions/catalog.json'
import rabbitExpressive from './midautumn-rabbit-expressive.manifest.json'
import type { RewardItem, RewardPolicy } from './models'
import type { Season } from '../appearance/seasons'
import { CURRENT_REWARD_ATLAS, CURRENT_REWARD_BACKGROUND } from './art'
import { MIDAutumnDuckReading } from './midautumn-duck-reading'
import catRepair from './midautumn-cat.manifest.json'
import midautumnFour from './midautumn-four.manifest.json'
import classicalEurope from './classical-europe.manifest.json'
import weddingFlower from './wedding-flower.manifest.json'
import fairytale from './fairytale.manifest.json'
import modernNewyear from './modern-newyear.manifest.json'
import christmas from './christmas.manifest.json'
import dragonboat from './dragonboat.manifest.json'
import cozyPajamas from './cozy-pajamas.manifest.json'
import birthdayGarden from './birthday-garden.manifest.json'
import music from './music.manifest.json'
import chef from './chef.manifest.json'
import garden from './garden.manifest.json'
import graduation from './graduation.manifest.json'
import cpaHonor from './cpa-honor.manifest.json'
import sunnySports from './sunny-sports.manifest.json'
import rainyWalk from './rainy-walk.manifest.json'
import campusFriends from './campus-friends.manifest.json'
import cityShopkeepers from './city-shopkeepers.manifest.json'
import vintageDetectives from './vintage-detectives.manifest.json'
import changanGarden from './changan-garden.manifest.json'
import dunhuangFlow from './dunhuang-flow.manifest.json'
import medievalKingdom from './medieval-kingdom.manifest.json'
import jinxiuMing from './jinxiu-ming.manifest.json'
import weekendPicnic from './weekend-picnic.manifest.json'
import halloween from './halloween.manifest.json'
import themeBackgrounds from './theme-backgrounds.manifest.json'
const seasons: Record<Season, string> = {
  spring: '春日',
  summer: '夏日',
  autumn: '秋日',
  winter: '新岁汉服',
}
const originalRewardCatalog: RewardItem[] = [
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
    hiddenFromShop: true,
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
    naturalOutline: true,
    stateAtlases: rabbitExpressive.states,
    ready: true,
    special: true,
    recommended: 'free-bg:autumn',
    description:
      '桂花头饰与淡紫中秋汉服。眨眨眼轻轻捣药，专注翻书并抚平书页，靠着软垫安心小憩，结束时笑眼鼓掌。',
    atlas: {
      path: 'rewards/midautumn/midautumn-rabbit-v2.png',
      width: 4096,
      height: 2048,
      columns: 8,
      rows: 4,
      framesPerState: 8,
      duration: 3.2,
      darkHaloFrames: [3],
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
  ...weddingFlower.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 婚礼花童 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '婚礼花童',
    tierLabel: '主题典藏服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 300,
    recommended: 'free-bg:spring',
    description: `${character.descriptions.idle} 学习时亲手翻书，休息闭眼小憩，结束后双爪鼓掌。`,
    stateAtlases: character.states,
  })),
  ...fairytale.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 童话奇遇 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '童话奇遇',
    tierLabel: '童话主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    recommended: 'free-bg:spring',
    description: `${character.descriptions.idle} 学习时亲手翻书，休息全程闭眼，结束时双手鼓掌。`,
    stateAtlases: character.states,
  })),
  ...modernNewyear.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 新岁暖绒 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '新岁暖绒',
    tierLabel: '新年主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:winter',
    description:
      `${character.descriptions.idle} 学习时亲手翻书，休息闭眼小憩，结束双爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...christmas.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 圣诞暖愿 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '圣诞暖愿',
    tierLabel: '圣诞主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:winter',
    description:
      `${character.descriptions.idle} 学习时亲手翻书，休息闭眼小憩，结束双爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...dragonboat.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 端午安康 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '端午安康',
    tierLabel: '端午主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    recommended: 'free-bg:summer',
    description:
      `${character.descriptions.idle} 学习时亲手翻书，休息闭眼小憩，结束双爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...cozyPajamas.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 晚安软梦 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '晚安软梦',
    tierLabel: '睡衣主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: false,
    price: 100,
    recommended: 'moon-bedroom-v1',
    description:
      `${character.descriptions.idle} 学习时亲手翻书，休息闭眼小憩，结束双爪鼓掌。` +
      (character.id === 'panda' ? ' 眼罩留在额头，睁眼、闭眼和笑眼均保留黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...birthdayGarden.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 奶油花园生日会 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '奶油花园生日会',
    tierLabel: '生日派对服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    recommended: 'fairy-garden-v1',
    description:
      `${character.descriptions.idle} 学习时先放好道具再亲手翻书，休息闭眼小憩，结束双爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...music.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 森林小小乐团 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '森林小小乐团',
    tierLabel: '乐器主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    description:
      `${character.descriptions.idle} 学习先安置乐器，再亲手翻书，休息闭眼小憩，结束自然鼓掌。` +
      (character.id === 'cat' ? ' 休息时使用同一闭眼表情，头部安静，只有极轻的缓慢呼吸。' : '') +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...chef.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 缤纷小厨房 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '缤纷小厨房',
    tierLabel: '厨师主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    description:
      `${character.descriptions.idle} 学习先放好厨具，再亲手翻书，休息闭眼小憩，结束自然鼓掌。` +
      (character.id === 'panda' ? ' 主页双眼保持睁开，所有表情均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...garden.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 花间小园丁 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '花间小园丁',
    tierLabel: '园丁主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description:
      `${character.descriptions.idle} 学习先放好园艺工具，再亲手翻书，休息闭眼小憩，结束自然鼓掌。` +
      (character.id === 'duck' ? ' 搭配奶油黄短筒园艺靴。' : '') +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...halloween.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 万圣奇妙夜 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '万圣奇妙夜',
    tierLabel: '万圣节主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    special: true,
    price: 150,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...weekendPicnic.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 周末野餐团 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '周末野餐团',
    tierLabel: '野餐主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...jinxiuMing.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 锦绣明风 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '锦绣明风',
    tierLabel: '明风主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 150,
    naturalOutline: true,
    description: `${character.descriptions.idle} ` +
      (character.id === 'bear' ? '学习沿用原有红色书册，扶稳后打开翻页。' : '学习先放稳道具，再扶书连贯翻页。') +
      '休息闭眼小憩，结束空爪轻轻鼓掌。' +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...medievalKingdom.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 中世纪小王国 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '中世纪小王国',
    tierLabel: '王国主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 150,
    naturalOutline: true,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪轻轻鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...dunhuangFlow.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 敦煌流彩 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '敦煌流彩',
    tierLabel: '敦煌流彩服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 150,
    naturalOutline: true,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪轻轻鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...changanGarden.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 长安游园会 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '长安游园会',
    tierLabel: '唐风游园服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    naturalOutline: true,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪轻轻鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...vintageDetectives.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 复古侦探社 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '复古侦探社',
    tierLabel: '侦探主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    naturalOutline: true,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束轻快庆祝。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...cityShopkeepers.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 城市小店员 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '城市小店员',
    tierLabel: '小店主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: `${character.descriptions.idle} 学习放稳道具后扶书翻页，休息闭眼小憩，结束空爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...campusFriends.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 校园好朋友 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '校园好朋友',
    tierLabel: '校园主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: `${character.descriptions.idle} 学习扶书翻页，休息闭眼小憩，结束空爪鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...rainyWalk.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 雨天散步日 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '雨天散步日',
    tierLabel: '雨天主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: `${character.descriptions.idle} 学习先放稳雨具，再亲手翻书，休息闭眼小憩，结束自然鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...sunnySports.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 晴日运动会 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '晴日运动会',
    tierLabel: '运动主题服装',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    price: 100,
    description: `${character.descriptions.idle} 学习先放好运动器材，再亲手翻书，休息闭眼小憩，结束自然鼓掌。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...cpaHonor.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 星曜荣誉殿堂 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '星曜荣誉殿堂',
    tierLabel: 'CPA全科通关礼',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    pool: ['graduation' as const],
    unlockGate: 'cpa-all-passed' as const,
    description:
      `${character.descriptions.idle} CPA专业六科及综合阶段正式通过后，一次免费领取七套，永久拥有。` +
      (character.id === 'panda' ? ' 睁眼、闭眼均保留完整黑眼圈。' : ''),
    stateAtlases: character.states,
  })),
  ...graduation.characters.map((character) => ({
    id: character.itemId,
    name: `${character.name} · 星光毕业季 · ${character.title}`,
    shortName: `${character.name} · ${character.title}`,
    series: '星光毕业季',
    tierLabel: '税务师全科通关礼',
    kind: 'outfit' as const,
    companionId: character.id,
    ready: true,
    pool: ['laurel' as const],
    unlockGate: 'tax-all-passed' as const,
    description:
      `${character.descriptions.idle} 税务师五科正式通过后，一次免费领取七套，永久保留。` +
      (character.id === 'panda' ? ' 睁眼、闭眼和笑眼均保留完整黑眼圈。' : ''),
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
const backgrounds: RewardItem[] = themeBackgrounds.themes.map((theme) => ({
  id: theme.itemId,
  name: theme.name,
  series: theme.series,
  tierLabel: theme.gate ? '全科通关背景' : '动态主题背景',
  kind: 'background',
  ready: true,
  image: theme.image,
  imagePosition: theme.existing ? '100% 50%' : '50% 65%',
  sceneMotion: theme.effect,
  price: theme.gate ? 0 : 80,
  ...(theme.gate ? { unlockGate: theme.gate as RewardItem['unlockGate'], pool: [theme.gate === 'tax-all-passed' ? 'laurel' as const : 'graduation' as const] } : {}),
  description: `${theme.series}配套场景，七位伙伴共用，带轻柔动态，可关闭动态效果。${theme.gate ? '全科正式通过后免费领取，永久拥有。' : '背景独立兑换，永久拥有。'}`,
}))
export const rewardCatalog: RewardItem[] = [
  ...originalRewardCatalog.map((item): RewardItem => {
    const background = backgrounds.find(b => b.id === item.id)
    if (background) return { ...item, ...background, ...(item.id === 'moon-bedroom-v1' ? { price: item.price } : {}) }
    const season = themeBackgrounds.seasons.find(s => s.itemId === item.id)
    if (season) return { ...item, sceneMotion: season.effect }
    const theme = themeBackgrounds.themes.find(t => t.series === item.series)
    return item.kind === 'outfit' && item.ready && theme ? { ...item, recommended: theme.itemId } : item
  }),
  ...backgrounds.filter(b => !originalRewardCatalog.some(i => i.id === b.id)),
]
export const rewardItem = (id: string | null | undefined) => rewardCatalog.find((x) => x.id === id)
export const itemPrice = (item: RewardItem, p: RewardPolicy) =>
  item.free || item.unlockGate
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
