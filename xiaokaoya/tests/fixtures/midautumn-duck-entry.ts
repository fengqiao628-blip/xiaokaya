import { rewardItem } from '../../src/rewards/catalog'

// This entry is served only by the local test harness, never the normal app build.
const info = await window.desktop.getInfo()
if (info.environment !== 'test' || location.hostname !== '127.0.0.1')
  throw Error('Duck trial requires an isolated local test profile')
const commerce = new URL(location.href).searchParams.get('fixture') === 'commerce'
if (commerce) rewardItem('midautumn-duck-v2')!.ready = true
const banner = document.createElement('div')
banner.textContent = commerce
  ? '阿鸭中秋 · 独立交易测试夹具 · 与正式资料分开保存'
  : '阿鸭中秋 · 已正式上架 · 此窗口使用独立体验资料'
banner.style.cssText =
  'position:fixed;bottom:8px;left:8px;z-index:10000;padding:7px 12px;border-radius:8px;background:#5b2936;color:white;font:13px sans-serif;pointer-events:none'
document.body.append(banner)
await import('../../src/renderer/src/main')
