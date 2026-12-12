import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve(import.meta.dirname,'..'),dir=path.join(root,'.runtime/update-0.10.26')
const read=f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8').replace(/^\uFEFF/,''))
const install=read('install-result.json'),data=read('after-summary.json'),shortcuts=read('shortcuts.json'),report=read('verification-summary.json')
assert.match(install.Version,/^0\.10\.26(?:\.0)?$/);assert.equal(install.PackageMatches,true)
assert.equal(data.allTablesExactMatch,true);assert.equal(data.formalDatabaseWritten,false)
assert.equal(shortcuts.length,2);assert.ok(shortcuts.every(s=>s.Version==='0.10.26.0'&&s.TargetExists))
const doc=`# 0.10.26 · 四季学习背景音乐播放器

2026-12-09（Asia/Shanghai）已更新至0.10.26.0，数据库继续使用V9，桌面与开始菜单原有快捷方式已核对。

新增「学习伙伴 → 四季学习背景音乐」：春夏秋冬四个本地音频位置、按当前季节或固定季节选曲、独立音乐音量、即时试听与暂停，首页也能手动控制。默认不播放，首次需要声音总开关和学习音乐开关都开启。之后开始或继续学习时淡入，暂停、结束与到时时淡出。语音朗读时降低音乐音量，结束后恢复；Serena按真实媒体结束信号恢复，Windows声音按本机SAPI播放状态恢复。锁屏、睡眠、关闭和备份恢复会停止，启动程序不补播音乐。

用户指定的素材文件夹D:\\小考鸭音乐已建立，含春、夏、秋、冬子目录、使用说明及四个官方曲目页面快捷方式。**本次没有取得、下载或附带四首星露谷歌曲文件。** 正式程序中的四个位置等待用户导入音频；验收采用独立生成的PCM测试音，未把测试音当作原歌曲，也未将测试音放进发行包。

导入MP3、OGG、WAV、M4A、FLAC时验证扩展名、格式头和80MB上限；本机副本以内容摘要命名，导入元数据串行、原子提交。app协议仅能读取四个已登记的音频路径，支持有限字节区间，不开放任意本地文件和远程媒体。更换音频保留原文件；取消或失败不覆盖当前曲目。音乐文件与本机播放偏好不在完整学习JSON内；换设备后须重新导入，不更改现有学习备份格式。

${report.unitChecks}项单元检查（${report.unitFiles}个文件）、类型检查和生产构建通过；原有乐器主题测试保留，新增测试采用background-music文件名，避免混淆。隔离桌面完整流程实际导入四个位置，验证解码播放、启动安静、语音压低和恢复、切换季节、音量变化、学习开始/暂停/继续/结束、总开关立即静音、重启后不自动播放、四个导入记录和偏好保留，以及1440/390宽窄屏无横向溢出。静态画面由主代理核对，未做独立视觉评审。${report.packagedFiles}个发行文件逐项核对，322条内置离线语音保留，未附带私人音频、测试和备份。

更新前保留0.10.25程序并完成工具可见路径的稳定只读备份。${data.tableCount}张表、${data.recordCount}条记录在安装前后逐条一致，未对正式学习资料写入测试记录。本轮未通过用户日常窗口独立核对存储路径，desktopProfileIndependentlyVerified为false。

本次打包曾因C盘空间不足失败。已将本项目0.10.0至0.10.23的24个历史安装包及其24个blockmap逐文件复制并校验SHA256后归档到D:\\小考鸭安装包归档，释放15181239608字节；当前程序、0.10.24/0.10.25安装包和学习备份留在原位置。可将归档文件移回release恢复旧路径。完整清单和校验值：.runtime/update-0.10.26/installer-archive.json，原release目录也有「历史安装包位置.txt」。

使用说明：[四季背景音乐](四季背景音乐-使用说明.md)。验证：.runtime/update-0.10.26/，.runtime/music-e2e/。安装包：release/Xiaokaoya-Setup-0.10.26-x64.exe。
`
fs.writeFileSync(path.join(root,'docs/安装与数据说明-0.10.26.md'),doc)
const insert=(file,line)=>{const old=fs.readFileSync(file,'utf8');if(old.includes(line))return;const m=/\r?\n\r?\n/.exec(old);assert.ok(m);const p=m.index+m[0].length;fs.writeFileSync(file,old.slice(0,p)+line+'\n\n'+old.slice(p))}
const line=`2026-12-09当前 **0.10.26 / V9** 已接入四季学习背景音乐播放器：本地音频导入、随季节选曲、音量、学习淡入淡出和语音压低。D:\\小考鸭音乐专用文件夹已建立，**四首实际歌曲尚未导入**。${report.unitChecks}项单元检查与隔离桌面流程通过，原程序与两个入口已更新，工具可见存档${data.tableCount}表${data.recordCount}条记录安装前后完全一致。详见[0.10.26安装说明](docs/安装与数据说明-0.10.26.md)。以下为历史记录。`
insert(path.join(root,'README.md'),line);insert(path.resolve(root,'../README.md'),line.replace('(docs/','(xiaokaoya/docs/'))
report.installedVersion=install.Version;report.shortcutsVerified=true;report.dataVerification={tableCount:data.tableCount,recordCount:data.recordCount,allTablesExactMatch:true,desktopProfileIndependentlyVerified:false}
fs.writeFileSync(path.join(dir,'verification-summary.json'),JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({installed:install.Version,localSlots:4,requestedSongsIncluded:false,unitChecks:report.unitChecks,toolVisibleDataPreserved:true}))
