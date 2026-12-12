import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root = path.resolve(import.meta.dirname, '..')
const dir = path.join(root, '.runtime/update-0.10.17')
const read = (file) =>
  JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF/, ''))
const installed = read('install-result.json')
const data = read('after-summary.json')
const unit = read('unit.json')
const pack = read('package-verification.json')
const shortcuts = read('shortcuts.json')
const flows = read('flow-summary.json')
assert.match(installed.Version, /^0\.10\.17(?:\.0)?$/)
assert.equal(installed.PackageMatches, true)
assert.equal(data.allTablesExactMatch, true)
assert.equal(data.formalDatabaseWritten, false)
assert.equal(unit.success, true)
assert.equal(unit.numPassedTests, 33)
assert.equal(pack.comparedBundledFiles, 681)
assert.equal(shortcuts.length, 2)
assert.ok(shortcuts.every((s) => s.Version === '0.10.17.0' && s.TargetExists))
assert.equal(flows.passed, 7)
const garden = JSON.parse(
  fs.readFileSync(path.join(root, 'src/rewards/garden.manifest.json'), 'utf8'),
)
const roles = {
  duck: '向日葵园丁',
  cat: '玫瑰花匠',
  bear: '果蔬种植师',
  rabbit: '花艺师',
  dog: '苗圃管理员',
  pig: '草莓采摘员',
  panda: '竹园养护师',
}
const rows = garden.characters.map((c) => `| ${c.name} | ${c.title} | ${roles[c.id]} |`).join('\n')
const doc = `# 0.10.17 · 花间小园丁正式上架

2026-12-02（Asia/Shanghai）已更新原安装目录，程序版本0.10.17.0，数据库仍为V9。桌面与开始菜单「小考鸭」快捷方式均指向该版本。

## 商品与入口

入口：「奖励与纪念 → 奖励商店」。选择伙伴后可预览四态，以100小鸭币兑换一套；兑换后在「搭配衣橱」应用。七套独立拥有，每套固定100币，不随普通/特别档规则变更而改价。

| 伙伴 | 服装 | 身份 |
| --- | --- | --- |
${rows}

## 已确认V6动作

保留14张透明PNG、28组状态、252个循环播放位置与56个学习入场位置。采用最终V6组合：阿鸭穿奶油黄短筒园艺靴；糯糯和布丁沿用V5整身协调动作，其余四位沿用V3。主页分别浇花、喷雾、松土、整理花束、推苗木车、整理草莓、擦拭竹叶。学习先放好道具，再从右向左翻书；休息安静闭眼，结束自然鼓掌。竹竹各表情保留完整黑眼圈，奶糖保留一条尾巴。

确认见design/花间小园丁-七位伙伴/商城上架确认-V6.json。正式PNG逐字节复制，动作配准、循环与入场时长均与确认稿一致。预览manifest及离线预览保留确认阶段历史标记，正式价格和上架状态以商城目录为准。商品ID为garden-<伙伴ID>-v1，其中V1是商品ID后缀，动作预览版本为V6。

## 验证与安装

33项相关检查（7个文件）、类型检查与生产构建通过。覆盖固定100币、余额不足无副作用、重复兑换只扣一次、旧商品和拥有记录保留、七套穿搭、V9备份恢复、毕业通关礼回归及原图动作一致性。

7条隔离桌面流程逐位通过：四态至少两轮播放、8帧学习入场、12帧翻书循环、安静闭眼休息、宽窄屏与关闭动画、通过正式UI学习得币、100币兑换、应用及跟随季节、计时运行与暂停、完整结束反馈、重启和备份恢复。测试均使用独立资料，未向正式资料写入测试记录。沿用原商城及衣橱界面，实际桌面截图已核对。

${pack.comparedBundledFiles}个打包文件与构建逐个核对，322条离线语音、四季665个播放位置检查通过。开发文件、测试资料和私人备份未进入发行包。安装前完成只读资料备份并保留旧程序目录，安装版本及ASAR与发行包一致，两个快捷入口保持原路径。

## 资料核对范围

工具可见存档共${data.tableCount}张表${data.recordCount}条记录，安装前后数据集ID、每张表与每条记录完全一致，数据库保持V9。没有恢复、替换或写入正式学习和奖励记录。完整JSON保存在项目根目录「私人备份」，核对记录在.runtime/update-0.10.17/。

核对针对工具可见存储路径的稳定只读副本，未通过用户日常窗口重新独立核对，desktopProfileIndependentlyVerified仍为false。历史路径和旧备份保留，未用旧副本覆盖当前资料。

桌面证据：.runtime/garden-published-0.10.17/<伙伴>/verification.json。安装包：release/Xiaokaoya-Setup-0.10.17-x64.exe。
`
fs.writeFileSync(path.join(root, 'docs/安装与数据说明-0.10.17.md'), doc)
const insert = (file, text) => {
  const old = fs.readFileSync(file, 'utf8')
  if (old.includes(text)) return
  const firstGap = /\r?\n\r?\n/.exec(old)
  assert.ok(firstGap)
  const pos = firstGap.index + firstGap[0].length
  fs.writeFileSync(file, old.slice(0, pos) + text + '\n\n' + old.slice(pos))
}
const line = `2026-12-02当前 **0.10.17 / V9** 已上架「花间小园丁」七套服装，每套固定100小鸭币。采用确认的V6动作与阿鸭园艺靴，原图、学习入场和翻书时序均保留。33项相关检查、7条隔离桌面流程及681个打包文件核验通过，原程序和两个快捷入口已更新。工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致；未向正式资料写入测试记录，本次未重新独立核对用户日常窗口。详见[0.10.17安装说明](docs/安装与数据说明-0.10.17.md)。以下为历史记录。`
insert(path.join(root, 'README.md'), line)
insert(
  path.resolve(root, '../README.md'),
  line.replace('docs/安装与数据说明', 'xiaokaoya/docs/安装与数据说明'),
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
console.log(
  JSON.stringify({
    published: true,
    series: garden.series,
    outfits: 7,
    price: 100,
    installed: installed.Version,
    relatedChecks: 33,
    desktopFlows: 7,
    toolVisibleDataPreserved: true,
  }),
)
