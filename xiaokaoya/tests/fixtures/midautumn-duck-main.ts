import { app } from 'electron'
import { rewardItem } from '../../src/rewards/catalog'
import '../../src/main/index'

// Separate test executable: normal main/index.ts never imports this entry.
if (
  app.isPackaged ||
  !/^midautumn-duck-commerce-\d+$/.test(process.env.XIAOKAOYA_E2E_PROFILE ?? '') ||
  !/^http:\/\/127\.0\.0\.1:\d+\/\?fixture=commerce$/.test(process.env.ELECTRON_RENDERER_URL ?? '')
)
  throw Error('Commerce fixture requires its isolated local profile and renderer')
rewardItem('midautumn-duck-v2')!.ready = true
