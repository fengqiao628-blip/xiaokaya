import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  dir = path.join(root, '.runtime/update-0.10.16')
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, ''))
const installed = read('install-result.json'),
  data = read('after-summary.json'),
  unit = read('unit.json'),
  pack = read('package-verification.json'),
  shortcuts = read('shortcuts.json')
assert.match(installed.Version, /^0\.10\.16(?:\.0)?$/)
assert.equal(installed.PackageMatches, true)
assert.equal(data.allTablesExactMatch, true)
assert.equal(data.formalDatabaseWritten, false)
assert.equal(unit.success, true)
assert.equal(unit.numPassedTests, 33)
assert.equal(pack.comparedBundledFiles, 667)
assert.equal(shortcuts.length, 2)
assert.ok(shortcuts.every((s) => s.Version === '0.10.16.0' && s.TargetExists))
const flows = read('flow-summary.json')
assert.equal(flows.passed, 7)
const chef = JSON.parse(fs.readFileSync(path.join(root, 'src/rewards/chef.manifest.json'), 'utf8'))
const roles = {
  duck: '面包师',
  cat: '草莓甜点师',
  bear: '川菜师傅',
  rabbit: '冰淇淋师',
  dog: '披萨师',
  pig: '中式点心师',
  panda: '咖啡师',
}
const rows = chef.characters
  .map((c) => '| ' + c.name + ' | ' + c.title + ' | ' + roles[c.id] + ' |')
  .join('\n')
const doc = `# 0.10.16 · 缤纷小厨房正式上架

2026-12-01（Asia/Shanghai）已更新原安装目录，程序版本0.10.16.0，数据库仍为V9。桌面与开始菜单「小考鸭」快捷方式均指向该版本。

## 商品与入口

入口：「奖励与纪念 → 奖励商店」。选择对应伙伴可预览四态，以150小鸭币兑换一套；兑换后在「搭配衣橱」应用。七套独立拥有，每套固定150币，不随普通/特别档规则变更而改价。

| 伙伴 | 服装 | 身份 |
| --- | --- | --- |
${rows}

## 已确认V2动作

保留14张透明PNG、28组状态、252个循环播放位置与56个学习入场位置。主页分别揉面、裱花、翻炒、挖冰淇淋、擀饼皮、整理寿桃包、咖啡拉花；学习先收好厨具，再从右向左翻书。竹竹主页沿用V2双眼睁开序列，排除原单眼眨眼的两个源姿势；所有表情保留完整黑眼圈。奶糖仅一条尾巴。七位休息均复用一张核对过的闭眼整帧，仅有最多0.35像素的整体缓慢纵向变化。

确认见design/厨师主题-七位伙伴/商城上架确认-V2.json。正式素材哈希、整帧配准、循环与入场时长均与确认稿一致。预览manifest和离线预览保持为确认阶段历史源文件，正式价格与上架状态以商城目录为准。商品ID为chef-<伙伴ID>-v1，其中V1是商品ID后缀，采用的动作预览版本为V2。

## 验证与安装

33项相关检查（7个文件）、类型检查与生产构建通过。覆盖固定价、余额不足无副作用、并发重复兑换只扣一次、旧商品和拥有记录保留、七套穿搭、完整JSON备份恢复、通关礼回归、原图与动作一致性，以及竹竹单眼源帧排除。

7条隔离桌面流程逐位通过：四态至少两轮播放、8帧学习入场、12帧翻书循环、全部伙伴安静闭眼休息、宽窄屏与关闭动画、通过正式UI学习得币、兑换、应用及跟随季节、计时运行与暂停、完整结束反馈、重启和备份恢复。竹竹实际SVG的主页源窗口均属于确认过的双眼睁开姿势。测试均使用隔离资料，未向正式学习资料写入测试记录。

${pack.comparedBundledFiles}个打包文件与构建逐个核对，322条离线语音和四季665个播放位置检查通过。开发文件、测试资料和私人备份未进入发行包。沿用原商店与衣橱界面，由主代理核对实际桌面截图。

安装前确认原程序退出，完成只读备份并保留旧程序目录后更新。安装版本和ASAR与发行包一致，原两个快捷入口保持原路径。

## 资料核对范围

工具可见存档共${data.tableCount}张表${data.recordCount}条记录，安装前后数据集ID、每张表与每条记录完全一致。数据库保持V9，没有恢复、替换或写入正式学习和奖励记录。前后完整JSON保存在项目根目录「私人备份」，核对记录在.runtime/update-0.10.16/。

资料核对针对工具可见存储路径的稳定只读副本，本次未通过用户日常窗口独立核对，desktopProfileIndependentlyVerified仍为false。历史路径和旧备份保留，未用旧副本覆盖当前资料。

桌面证据：.runtime/chef-published-0.10.16/<伙伴>/verification.json。安装包：release/Xiaokaoya-Setup-0.10.16-x64.exe。
`
fs.writeFileSync(path.join(root, 'docs/安装与数据说明-0.10.16.md'), doc)
const insert = (file, text) => {
  const old = fs.readFileSync(file, 'utf8')
  if (old.includes(text)) return
  const m = /\r?\n\r?\n/.exec(old)
  assert.ok(m)
  const pos = m.index + m[0].length
  fs.writeFileSync(file, old.slice(0, pos) + text + '\n\n' + old.slice(pos))
}
const line = `2026-12-01当前 **0.10.16 / V9** 已上架「缤纷小厨房」七套服装，每套固定150小鸭币。采用确认的V2厨师四态：竹竹主页双眼睁开，全部表情保留完整黑眼圈；学习先收好厨具再翻书，奶糖仅一条尾巴，七位休息安静闭眼。33项相关检查、7条隔离桌面流程与667个打包文件核验通过，原程序及两个快捷入口已更新。工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致；未向正式资料写入测试记录，本次未重新独立核对用户日常窗口。详见[0.10.16安装说明](docs/安装与数据说明-0.10.16.md)。以下为历史记录。`
insert(path.join(root, 'README.md'), line)
insert(
  path.resolve(root, '../README.md'),
  line.replace('docs/安装与数据说明', 'xiaokaoya/docs/安装与数据说明'),
)
insert(
  path.join(root, 'docs/design/厨师主题-七位伙伴/DESIGN.md'),
  '2026-12-01商城接入：用户确认V2双眼修正后，以「缤纷小厨房」上架七套服装，每套150小鸭币，原图、动作与时长保持一致。正式程序0.10.16。预览manifest保留设计确认时的draft/published=false标记，不在上架后重建；确认见商城上架确认-V2.json，发布见[安装说明](../../安装与数据说明-0.10.16.md)。',
)
const summary = read('verification-summary.json')
summary.installedVersion = installed.Version
summary.shortcutsVerified = true
summary.dataVerification = {
  tableCount: data.tableCount,
  recordCount: data.recordCount,
  allTablesExactMatch: true,
  desktopProfileIndependentlyVerified: false,
}
fs.writeFileSync(
  path.join(dir, 'verification-summary.json'),
  JSON.stringify(summary, null, 2) + '\n',
)
const pendingFile = path.join(dir, 'pending-install.json')
if (fs.existsSync(pendingFile)) {
  const pending = read('pending-install.json')
  pending.status = 'complete'
  pending.installedVersion = installed.Version
  pending.pendingReason = null
  pending.nextAction = null
  pending.completedAt = new Date().toISOString()
  fs.writeFileSync(pendingFile, JSON.stringify(pending, null, 2) + '\n')
}
console.log(
  JSON.stringify({
    published: true,
    series: '缤纷小厨房',
    outfits: 7,
    price: 150,
    installed: installed.Version,
    relatedChecks: 33,
    desktopFlows: 7,
    dataPreserved: true,
  }),
)
