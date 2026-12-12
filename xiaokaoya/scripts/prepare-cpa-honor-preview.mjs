import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import assert from 'node:assert/strict'

const root = path.resolve(import.meta.dirname, '..')
const design = path.join(root, 'docs/design/CPA通关奖励-七位伙伴')
const out = path.join(root, '.runtime/cpa-honor-v1')
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8')
const saveNew = (f, value) => {
  const file = path.join(root, f)
  assert.ok(!fs.existsSync(file), 'Refuse overwrite ' + f)
  fs.writeFileSync(file, value)
}
const reference = '星曜荣誉殿堂-七位伙伴-服装概念V1.png'
const approved = JSON.parse(
  fs.readFileSync(path.join(design, '设计配置与完整提示词-V1.json'), 'utf8'),
)
const specs = {
  duck: {
    fullName: '小鸭阿鸭',
    prop: '星曜奖杯',
    identity:
      'TOP LEFT small fluffy YELLOW DUCK with orange bill. Exact cream-white tailored jacket and gold cuffs/embroidery, sapphire-blue short shoulder cape with gold laurel trim, blue short trousers, cream-white gold-star ankle shoes, delicate gold laurel headband. Two yellow wings only. Keep the footwear on both feet in every pose.',
    home: '双翅托稳星曜奖杯，缓缓抬到胸前展示，再轻轻放回原高度。',
    homeEn:
      'Hold ONE gold star trophy by its stem and solid base with BOTH wings throughout. Sequential poses1..8: supported at waist, lift1cm, lift2cm, lift3cm to chest BELOW bill, hold steady, lower2cm, lower1cm, exact initial waist pose. The same trophy stays upright, same size, no detached star, no hand switching. Tiny wrist and elbow movements; head straight and steady.',
    object: 'the SAME golden STAR trophy with solid gold pedestal base',
  },
  cat: {
    fullName: '小猫奶糖',
    prop: '荣誉邀请函',
    identity:
      'TOP SECOND ORANGE TABBY CAT, forehead stripes, cream muzzle, pink nose. Exact coral-red puff-sleeve ceremonial dress, ivory ruffles and pearl trim, red oval gemstone collar brooch, red-gold star bow above one ear, red Mary Jane shoes with tiny gold stars. EXACTLY ONE orange tail emerges from the viewer-right hip, no second curl, tail or orange appendage behind the other sleeve.',
    home: '双爪捧稳荣誉邀请函，轻轻转正金色星封，向前展示后收回。',
    homeEn:
      'Both paws support ONE thick ivory sealed envelope with red ribbon and gold star seal. Poses1..8: envelope upright at waist, tip top edge2degrees toward viewer, tip4degrees, center seal square toward viewer, hold, ease back2degrees, return toward vertical, exact start. Two paws stay touching lower side edges; do not open the sealed envelope or spawn a second paper. Fixed calm head and one tail.',
    object:
      'the SAME ivory sealed envelope with red ribbon and gold star seal, propped securely in a small shallow holder',
  },
  bear: {
    fullName: '小熊栗子',
    prop: '桂冠勋章盒',
    identity:
      'TOP THIRD honey-brown TEDDY BEAR with round ears and cream muzzle. Exact amber-gold patterned waistcoat, ivory shirt and cuffs, deep peacock-blue short tailcoat/cape and shorts, brown-gold round shoes, small gold star-laurel crown leaving ears visible.',
    home: '双爪托住打开的桂冠勋章盒，平稳向前展示，再收回身前。',
    homeEn:
      'Both paws hold lower side edges of ONE open navy velvet medal case containing ONE gold star-laurel medal. Lid stays open at fixed90degrees. Poses1..8: case supported before waist, move forward1cm, forward2cm, gently angle whole case3degrees toward viewer, hold, angle back, withdraw1cm, exact start. Box/lid/medal remain one connected rigid object, no floating lid or medallion, no new medals.',
    object:
      'the SAME open navy velvet medal case with ONE gold star-laurel medal; box base rests on the stand and lid stays open',
  },
  rabbit: {
    fullName: '小兔糯糯',
    prop: '紫晶星形摆件',
    identity:
      'TOP RIGHT IVORY WHITE RABBIT with TWO complete long upright pink-inner ears. Exact bright amethyst and lavender tiered ceremonial dress, cream sash and ivory ruffles, gold stars and pearl drapes, lavender round shoes, pearl star headband around ear bases. No missing ear or extra ear. Both eyes share the same eyelid expression.',
    home: '双爪托住紫晶星摆件，微微抬起、向前展示，再稳稳收回。',
    homeEn:
      'Hold ONE translucent lavender faceted STAR sculpture on a small purple-gold solid base using both paws. Poses1..8: supported at waist, lift1cm, lift2cm, gently angle3degrees toward viewer, hold, straighten, lower1cm, exact start. All weight stays in the two paws, no levitation. Head remains upright and steady; both eyes naturally open together or both softly smiling, never wink.',
    object: 'the SAME lavender crystal star sculpture with purple-gold solid pedestal base',
  },
  dog: {
    fullName: '小狗布丁',
    prop: '荣誉纪念册',
    identity:
      'BOTTOM LEFT golden-brown floppy-eared DOG, cream muzzle, TWO long soft hanging ears. Exact bright teal-jade short tailcoat with gold laurel embroidery, cream waistcoat, gold bow tie, ivory short trousers, green-white round formal shoes. No hat, ears fully visible.',
    home: '一爪托稳青金纪念册，另一爪轻抚封面桂冠，再回到捧书姿势。',
    homeEn:
      'Hold ONE CLOSED green-gold honor album upright before belly. LEFT paw supports book bottom/spine continuously. RIGHT paw gently smooths gold laurel on cover:1 at lower-right edge,2 touches cover,3 slides2cm toward center,4 pauses on laurel,5 slides back1cm,6 releases cover,7 returns to side edge,8 exact start. Book stays rigid and closed; no page turning in home action. Two connected arms, natural shoulders, quiet level head.',
    object:
      'the SAME CLOSED green-gold honor album with gold laurel on cover, upright in a small book cradle; this is DISTINCT from the blue reading book',
  },
  pig: {
    fullName: '小猪桃桃',
    prop: '庆功花束',
    identity:
      'BOTTOM CENTER pale PINK PIG with triangular ears, round pink snout, rosy cheeks. Exact peach-coral layered ceremonial dress, ivory ruffles, short golden embroidered shoulder cape, tiny gold rose headband, coral round Mary Jane shoes. Keep nose and two ears recognizable.',
    home: '一爪捧稳庆功花束，另一爪轻理金色缎带，再自然扶住花束。',
    homeEn:
      'LEFT paw continuously supports ONE compact champagne-yellow/coral-pink bouquet by wrapped stems, at waist below face. RIGHT paw1 holds lower wrapper edge,2 slides toward gold ribbon knot,3 touches knot,4 gently straightens same ribbon loop,5 releases knot,6 withdraws2cm,7 returns to wrapper edge,8 exact start. Same flowers and paper wrapper throughout, no plucking or multiplying flowers, no human fingers.',
    object:
      'the SAME champagne-yellow/coral-pink bouquet with ivory paper and gold ribbon, standing securely in a small matching ivory vase',
  },
  panda: {
    fullName: '熊猫竹竹',
    prop: '翡翠桂冠奖座',
    identity:
      'BOTTOM RIGHT PANDA with ivory-white head, TWO dark round ears, BLACK paws and TWO COMPLETE solid DARK BLACK-BROWN oval eye patches. Exact emerald-green Chinese standing-collar ceremonial coat and short shoulder cape with gold bamboo/laurel embroidery, ivory trousers, green-white gold-trim shoes, delicate gold star-laurel crown. Each dark patch fully encloses its eye at ALL times, open, sleeping or smiling. Never erase patches when eyelids close.',
    home: '双爪扶稳翡翠桂冠奖座，轻轻抬起展示，再回到自然捧持位置。',
    homeEn:
      'Both black paws support ONE jade-green shield-shaped glass honor award, gold laurel and star emblem and SOLID gold base. Poses1..8: waist level, lift1cm, lift2cm, present to viewer without rotating head, hold, lower1cm, lower toward start, exact start. Both eyes stay OPEN together inside TWO complete dark oval patches for every home pose. Same rigid shield/base and paw contact, no floating award or winks.',
    object:
      'the SAME jade-green shield-shaped glass award with gold laurel/star and solid gold base',
  },
}
const common = `Identity-preserving watercolor whole-character sprite sheet. Reference1 is the APPROVED seven-character CPA honor costume board: use ONLY the specified animal and exact outfit, colors, headpiece, face, footwear and prop. If reference2 is provided, it is the same character base atlas and must be matched exactly. Warm watercolor/colored-pencil plush storybook style, round head, short chubby animal body, connected natural neck/shoulders. Every cell is ONE COMPLETE redrawn character and all props, NOT separately pasted head/arms. Fixed frontal camera and constant character size within each state. Exactly TWO connected short arms/paws and TWO legs. All shoes, ears, dress, tails and objects fit within each cell with generous margins. Stable upright head, no side turn, exaggerated bow, nodding or repetitive head sway. Both eyes always have matching eyelid state; no wink. CAT: EXACTLY ONE orange tail on VIEWER-RIGHT only, never an orange curl behind other arm. PANDA: TWO FULL solid dark oval eye patches remain around OPEN pupils AND CLOSED eyelids, never shrink, pale, disappear or become the eyelid itself. Full black ears and paws remain. No text, labels, numbers, grid lines, background, floor shadow, confetti, sparkles or particles outside the character. TRUE transparent alpha background; completely CLEAR horizontal and vertical gutters between EVERY cell. Clean regularly spaced4-column grid, no overlaps. One small plain ivory-gold display stand at VIEWER-LEFT supports the SAME honor prop during rest/ending/reading. A tiny plain stool supports the seated animal, no chair back. No copied reference poster labels or other animals.`
const prompts = []
const characters = approved.characters.map((c) => {
  const s = specs[c.id]
  const parking = `${s.object} on the SAME tiny ivory-gold stable stand at VIEWER-LEFT`
  const entry = `8 sequential seated entry poses:1 hold the original honor object at waist with both paws, CLOSED BLUE reading book already on lap;2 gently move held object toward the LEFT stand;3 lower object toward stand while both paws still support it;4 BASE/wrapper/book cradle makes full contact with stand;5 object securely supported on stand, both paws still lightly touch its edges;6 release object only AFTER support, withdraw BOTH empty paws toward lap;7 both paws touch closed BLUE book on lap;8 open BLUE book calmly. The original object remains visibly PARKED on same LEFT stand after pose4. Dog honor album is green and remains parked; blue reading book is a separate pre-existing book. For bouquet use the holder/vase as support. Never drop, teleport or duplicate objects, and never have three hands.`
  const base = `${common}\nIDENTITY: ${s.identity}\nONE portrait PNG with EXACTLY4 COLUMNS x6 ROWS,24 full poses, row-major reading left-to-right top-to-bottom. Target1536x2304 or1024x1536, large clear cells.\nTOP TWO ROWS=8 HOME poses: ${s.homeEn}\nMIDDLE TWO ROWS=8 QUIET REST poses: the same character sits comfortably upright on the tiny stool, CLOSED blue book on lap, both paws gently resting on it. ${parking} remains securely parked and unchanged. BOTH eyelids gently CLOSED in identical downward sleeping arcs in ALL8 poses. Keep head direction and angle exactly fixed, do not turn/bow/sway/nod. Only imperceptible torso breathing. No changing mouth, no one-eye open, no happy upward eye arc in rest. Cat one tail on viewer-right only. Panda keeps TWO COMPLETE dark eye patches around BOTH closed lids, same size as open-eye patches. Rest pose8 matches pose1.\nBOTTOM TWO ROWS=8 gentle APPLAUSE/END poses: same seated frontal posture, closed blue book on lap, ${parking} unchanged. Both paws FREE and in front of chest, no object held.1 paws separated20cm;2 elbows gently draw inward;3 paws nearly meet;4 palms touch softly for one clap;5 palms separate3cm;6 separate10cm;7 open toward initial position;8 exact initial pose. Both eyes naturally open together, small proud smile, no wink or moving head direction. Shoulders and elbows connect naturally and remain at same height. No duplicate book, tail, arms or award.\nThe horizontal transparent separators between6 rows and vertical separators between4 columns must be fully clear. Include full stand legs and both shoes in every rest/end cell. No cell borders or painted checkerboard.`
  const study = `${common}\nIDENTITY: ${s.identity}\nONE portrait PNG with EXACTLY4 COLUMNS x5 ROWS,20 full sequential seated poses, row-major left-to-right top-to-bottom. Target1536x1920 or1024x1280. ALL20 frames have same seated frontal body, same head size and quiet head angle, same outfit/crown and TWO visible shoes. Eyes look naturally toward book by moving pupils slightly downward, with NO head turn or deep bow.\nTOP TWO ROWS=8 ENTRY poses: ${entry}\nBOTTOM THREE ROWS=12 RIGHT-TO-LEFT SINGLE-PAGE TURN poses. ${parking} is parked securely and stays the SAME in ALL12. BLUE book is open supported on lap. LEFT paw anchors lower-left cover edge throughout. RIGHT paw carries ONE cream paper page by its LOWER-RIGHT corner continuously to LEFT; right paw and paper remain in visible contact. Phase1 calm reading, right paw at lower-right corner;2 pinch SAME corner;3 raise SAME page30degrees;4 raise60degrees;5 page upright90degrees above spine;6 carry across spine toward LEFT120degrees;7 lower SAME page150degrees on LEFT;8 page nearly flat175degrees on LEFT;9 press page flat LEFT;10 release page;11 EMPTY right paw returns along lower book edge to right side;12 exact initial reading pose. Paper visibly curls with hand; cover stays blue and rigid. Same number and size of paws throughout. No random detached page, floating paper, waving hand under static page, cover flipping, reversed motion or extra arms. Eyes BOTH OPEN together while reading. Cat only ONE tail on viewer-right, panda TWO complete solid dark eye patches in EVERY pose. Exact same outfit/crown/prop/stand/book proportions from start to end; no head rotation.\nEntire body, crown, ears, shoes, stool, stand and prop must fit in each cell, with fully transparent generous gutters. No background, labels or grid lines.`
  prompts.push(
    { id: c.id, kind: 'base', target: `assets/${c.id}-base-v1.png`, prompt: base },
    { id: c.id, kind: 'study', target: `assets/${c.id}-study-v1.png`, prompt: study },
  )
  return {
    ...c,
    fullName: s.fullName,
    instrument: s.prop,
    prop: s.prop,
    home: s.home,
    homeEn: s.homeEn,
    identity: s.identity,
    entry,
    parking,
    itemId: `cpa-honor-${c.id}-v1`,
    baseFile: `assets/${c.id}-base-v1.png`,
    studyFile: `assets/${c.id}-study-v1.png`,
    ready: false,
    price: null,
    quietRest: true,
    frameSelection: { rest: Array(8).fill(0) },
  }
})
fs.mkdirSync(path.join(design, 'assets'), { recursive: true })
fs.mkdirSync(out, { recursive: true })
saveNew(
  'docs/design/CPA通关奖励-七位伙伴/服装确认-V1.json',
  JSON.stringify(
    {
      approvedAt: '2026-12-02',
      userInstruction: '可以，设计配套动作吧。',
      costumeApproved: true,
      sourceSha256: crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(design, reference)))
        .digest('hex'),
      scope: '七位服装与四态动作制作；尚未接入CPA通关判定。',
    },
    null,
    2,
  ) + '\n',
)
saveNew(
  'docs/design/CPA通关奖励-七位伙伴/动作配置与提示词.json',
  JSON.stringify(
    {
      version: 1,
      series: approved.seriesName,
      reference,
      revision: 'CPA荣誉四态预览 V1',
      draft: true,
      published: false,
      price: null,
      giftOnly: true,
      introFrames: 8,
      studyRows: 5,
      characters,
    },
    null,
    2,
  ) + '\n',
)
saveNew(
  'docs/design/CPA通关奖励-七位伙伴/imagegen-动作完整提示词.json',
  JSON.stringify({ mode: '内置 image_gen', reference, prompts }, null, 2) + '\n',
)
const brand = (s) =>
  s
    .replaceAll('厨师主题-七位伙伴', 'CPA通关奖励-七位伙伴')
    .replaceAll('缤纷小厨房', '星曜荣誉殿堂')
    .replaceAll('CHEF', 'CPA_HONOR')
    .replaceAll('Chef', 'CpaHonor')
    .replaceAll('chef', 'cpaHonor')
    .replaceAll('cpaHonor-', 'cpa-honor-')
    .replaceAll('cpaHonor.html', 'cpa-honor.html')
    .replaceAll('厨师四态初版', 'CPA荣誉四态预览')
    .replaceAll('厨具', '荣誉道具')
    .replaceAll('厨艺', '荣誉展示')
    .replaceAll('厨师', '荣誉')
let builder = brand(read('scripts/build-chef-preview.mjs'))
builder = builder.replace(
  /const homeDescriptions = \{[\s\S]*?\n\}/,
  'const homeDescriptions = ' +
    JSON.stringify(Object.fromEntries(characters.map((c) => [c.id, c.home])), null, 2),
)
builder = builder
  .replace('idle: Array(8).fill(300)', 'idle: Array(8).fill(450)')
  .replace('celebrate: Array(8).fill(350)', 'celebrate: Array(8).fill(380)')
  .replace('[350, 350, 380, 420, 400, 360, 340, 460]', '[450, 450, 450, 450, 450, 450, 400, 500]')
  .replaceAll('停下手里的活', '收稳荣誉道具')
  .replaceAll('轻轻收起工具', '轻轻移向展台')
saveNew('scripts/build-cpa-honor-preview.mjs', builder)
let template = brand(read('scripts/art-preview/chef.html'))
template = template
  .replace('CPA荣誉四态预览 V1 · 未上架', 'CPA通关礼 · 动作预览 V1')
  .replace('尚未上架', '专属通关礼 · 待动作确认')
saveNew('scripts/art-preview/cpa-honor.html', template)
for (const file of [
  'check-chef-preview.mjs',
  'check-chef-performance.mjs',
  'render-chef-overview.mjs',
  'serve-chef-preview.mjs',
  'pack-chef-preview.mjs',
])
  saveNew('scripts/' + file.replace('chef', 'cpa-honor'), brand(read('scripts/' + file)))
saveNew(
  'scripts/pack-cpa-honor-preview.ps1',
  brand(read('scripts/pack-chef-preview.ps1')).replace('四态预览V2.zip', '四态预览V1.zip'),
)
console.log(
  JSON.stringify({
    prepared: true,
    characters: 7,
    prompts: 14,
    sourcePoses: 308,
    loopPositions: 252,
    studyEntryPositions: 56,
    giftPreview: true,
  }),
)
