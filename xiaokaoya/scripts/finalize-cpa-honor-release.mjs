import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root = path.resolve(import.meta.dirname, '..'),
  dir = path.join(root, '.runtime/update-0.10.18')
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8').replace(/^\uFEFF/, ''))
const installed = read('install-result.json'),
  data = read('after-summary.json'),
  unit = read('unit.json'),
  pack = read('package-verification.json'),
  shortcuts = read('shortcuts.json'),
  flows = read('flow-summary.json')
assert.match(installed.Version, /^0\.10\.18(?:\.0)?$/)
assert.equal(installed.PackageMatches, true)
assert.equal(data.allTablesExactMatch, true)
assert.equal(data.formalDatabaseWritten, false)
assert.equal(unit.success, true)
assert.equal(unit.numPassedTests, 57)
assert.equal(pack.comparedBundledFiles, 695)
assert.equal(flows.passed, 2)
assert.equal(shortcuts.length, 2)
assert.ok(shortcuts.every((s) => s.Version === '0.10.18.0' && s.TargetExists))
const art = JSON.parse(
  fs.readFileSync(path.join(root, 'src/rewards/cpa-honor.manifest.json'), 'utf8'),
)
const rows = art.characters.map((c) => `| ${c.name} | ${c.title} |`).join('\n')
const doc = `# 0.10.18 · CPA全科通关礼正式接入

2026-12-03（Asia/Shanghai）已更新原安装目录，程序版本0.10.18.0，数据库保持V9。原桌面与开始菜单「小考鸭」入口均指向该版本。

## 七套服装与领取入口

系列名「星曜荣誉殿堂」，作为CPA全科通关专属奖励，一次免费领取全部七套，永久拥有。

| 伙伴 | 服装名称 |
| --- | --- |
${rows}

在「奖励与纪念 → 奖励商店」选择伙伴，可预览四态及查看领取条件。领取入口为「奖励与纪念 → 通关礼 → CPA全科通关礼 · 星曜荣誉殿堂」，领取后在「搭配衣橱」应用。

## 通过条件与保存

以「我的科目」保存的正式通过结果为依据：会计、审计、财务成本管理、公司战略与风险管理、经济法、税法六科全部通过，并且「职业能力综合测试」整体通过。界面分别显示专业阶段0–6科与综合阶段状态。

支持跨年度累计，包含已归档的年度科目，重复年度记录对同一科只计一次。模考、单独的专业阶段确认和其他考试成绩不能代替完整条件。综合测试以现有系统中的整体正式通过状态判断。

领取时重新检查最新保存结果，七套服装与七份领取记录在同一事务内保存；并发或重复点击不会重复发放，也不扣小鸭币。领取后在衣橱手动应用，既有穿搭与计时保留。已领取的服装在成绩更正及完整备份恢复后仍永久保留；领取前的未通过状态会阻止领取。

CPA与税务师使用各自的领取记录命名空间，两个通关礼可以同时拥有。备份校验拒绝部分套装、购买来源、错用税务师领取来源或错误考试类别的CPA奖励记录。沿用原V9数据结构与安装标识。

## 已确认动作与验证

采用确认的V1四态动作，14张透明PNG按字节复制；28组状态、252个循环播放位置与56个学习入场位置的裁剪、整体配准和时长均保持一致。保留奶糖单尾、竹竹完整黑眼圈、安静闭眼休息，以及桃桃排除重复书本姿势后的最终入场顺序。

57项相关检查（8个文件）、类型检查与生产构建通过。覆盖条件不足、仅专业阶段通过、仅综合阶段通过、跨年度与归档、整套原子领取、失败回滚、重复领取、备份校验及两个通关礼共存。

两条隔离桌面完整流程通过：CPA全科通关礼与税务师通关礼回归。通过实际界面录入正式成绩，验证领取前锁定、达成后免费领取七套、七位四态播放与衣橱应用、手机显示、成绩更正后永久拥有、重启及完整JSON备份恢复。原图与实际桌面截图由主代理核对。所有测试均使用独立资料，未向正式资料写入测试考试或奖励记录。

${pack.comparedBundledFiles}个打包文件与生产构建逐个核对，322条离线语音与四季665个播放位置检查通过。开发文件、测试资料和私人备份未进入发行包。

## 安装与资料核对范围

安装前完成只读资料备份并保留旧程序目录。安装版本和ASAR与发行包一致，两个原有快捷方式均核对至0.10.18.0。

工具可见存档共${data.tableCount}张表${data.recordCount}条记录，安装前后数据集ID、每张表及每条记录完全一致，数据库保持V9。完整JSON保存在项目根目录「私人备份」，核对记录在.runtime/update-0.10.18/。

上述核对针对工具可见存储路径的稳定只读副本，本轮未通过用户日常窗口重新独立核对，desktopProfileIndependentlyVerified仍为false。历史路径及备份保留，未用旧副本覆盖当前资料。

动作确认：design/CPA通关奖励-七位伙伴/通关礼配置确认-V1.json。
桌面证据：.runtime/cpa-honor-gift-0.10.18/verification.json与.runtime/tax-graduation-regression-0.10.18/verification.json。
安装包：release/Xiaokaoya-Setup-0.10.18-x64.exe。
`
fs.writeFileSync(path.join(root, 'docs/安装与数据说明-0.10.18.md'), doc)
const insert = (file, text) => {
  const old = fs.readFileSync(file, 'utf8')
  if (old.includes(text)) return
  const m = /\r?\n\r?\n/.exec(old)
  assert.ok(m)
  const pos = m.index + m[0].length
  fs.writeFileSync(file, old.slice(0, pos) + text + '\n\n' + old.slice(pos))
}
const line = `2026-12-03当前 **0.10.18 / V9** 已接入「星曜荣誉殿堂」CPA全科通关礼，专业六科及综合阶段均录入正式通过后，一次免费领取七套，永久拥有。57项相关检查、CPA与税务师两条隔离桌面完整流程及695个打包文件核验通过，原程序和两个快捷入口已更新。工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致；未向正式资料写入测试记录，本轮未重新独立核对用户日常窗口。详见[0.10.18安装说明](docs/安装与数据说明-0.10.18.md)。以下为历史记录。`
insert(path.join(root, 'README.md'), line)
insert(
  path.resolve(root, '../README.md'),
  line.replace('docs/安装与数据说明', 'xiaokaoya/docs/安装与数据说明'),
)
insert(
  path.join(root, 'docs/design/CPA通关奖励-七位伙伴/DESIGN.md'),
  '2026-12-03正式接入：七套命名沿用确认稿，以「星曜荣誉殿堂」作为CPA全科通关礼。专业六科与综合阶段整体正式通过后免费领取全部七套。正式程序0.10.18；动作与时长保持确认稿一致，预览文件保留历史确认标记。详见[安装与数据说明](../../安装与数据说明-0.10.18.md)。',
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
  pending.installationStarted = true
  pending.previousInstalledVersion = pending.currentInstalledVersion
  pending.currentInstalledVersion = installed.Version
  pending.installedVersion = installed.Version
  pending.blockingCondition = null
  pending.nextAction = null
  pending.completedAt = new Date().toISOString()
  fs.writeFileSync(pendingFile, JSON.stringify(pending, null, 2) + '\n')
}
console.log(
  JSON.stringify({
    published: true,
    series: art.series,
    giftOnly: true,
    outfits: 7,
    installed: installed.Version,
    relatedChecks: unit.numPassedTests,
    desktopFlows: flows.passed,
    toolVisibleDataPreserved: true,
  }),
)
