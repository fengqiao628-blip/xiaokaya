import { expect, it } from 'vitest'
import { atlasPlaybackAt } from '../../src/rewards/atlas-timing'
it('plays the four entry poses once, then reads and loops without replaying the props', () => {
  const loop=[1400,140,180,180,180,180,180,180,180,160,160,480]
  const intro=[420,480,380,420]
  for(const [time,frame] of [[0,0],[419,0],[420,1],[899,1],[900,2],[1279,2],[1280,3],[1699,3]])
    expect(atlasPlaybackAt(time,loop,intro)).toMatchObject({frame,intro:true})
  expect(atlasPlaybackAt(1700,loop,intro)).toMatchObject({frame:0,intro:false,remainingMs:1400})
  expect(atlasPlaybackAt(3100,loop,intro)).toMatchObject({frame:1,intro:false})
  const total=loop.reduce((a,b)=>a+b,0)
  for(const laps of [1,2,20,100])
    expect(atlasPlaybackAt(1700+total*laps,loop,intro)).toMatchObject({frame:0,intro:false})
  expect(atlasPlaybackAt(50,loop)).toEqual({frame:0,intro:false,remainingMs:1350})
})
