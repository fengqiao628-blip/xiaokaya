import { readFileSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { resolve, join, sep } from 'node:path'
import assert from 'node:assert/strict'

const root = resolve(import.meta.dirname, '..')
const design = resolve(root, 'docs/design/生日派对-七位伙伴')
const output = resolve(root, '.runtime/birthday-v1')
const target = resolve(output, 'portable')
assert.ok(target.startsWith(join(root, '.runtime') + sep))
const check = JSON.parse(readFileSync(resolve(output, 'playback-check.json'), 'utf8'))
assert.equal(check.passed, true)
assert.equal(check.published, false)
writeFileSync(
  resolve(design, 'README.txt'),
  '奶油花园生日会 · 七位伙伴四态动作 V1\r\n\r\n' +
    '用浏览器打开“动态预览.html”。全部素材已内嵌，离线可用，也可单独复制这份HTML。\r\n' +
    '上方切换七位伙伴，下方可四态对照或放大某个动作。学习先播放4帧放好道具和开书，再循环12帧翻书；可选择半速慢放、暂停动画或逐帧查看。\r\n' +
    '主页保留原图道具，学习一爪扶书一爪翻页，休息全程闭眼，结束空出双手鼓掌。\r\n' +
    '本轮只制作预览，未定价、未上架，不修改正式学习记录或余额。\r\n\r\n' +
    '原始PNG在assets中；已确认服装参考为生日派对-七位伙伴-服装设计V3-道具版.png；完整内置imagegen动作提示词为imagegen-动作完整提示词.json。\r\n' +
    '七位伙伴-四态总览.png用于快速比较；各伙伴的“学习12帧检查.png”用于检查手与纸张的接触。\r\n',
)
mkdirSync(target, { recursive: true })
cpSync(design, target, { recursive: true })
mkdirSync(resolve(target, '检查记录'), { recursive: true })
for (const file of ['playback-check.json', 'structure.json', 'visual-review.json', 'atlas-inspection.json'])
  cpSync(resolve(output, file), resolve(target, '检查记录', file))
cpSync(resolve(output, 'oil-ui/report.json'), resolve(target, '检查记录', '界面检查.json'))
console.log(
  JSON.stringify({ directory: target, offline: true, characters: 7, states: 28, frames: 252 }),
)
