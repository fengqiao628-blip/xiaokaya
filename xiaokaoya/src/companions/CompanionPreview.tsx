import { useState } from 'react'
import { Companion, companions, type CompanionState } from './Companion'
import './preview.css'
import { useAppearance } from '../appearance/AppearanceProvider'

const poses: { state: CompanionState; label: string; description: string }[] = [
  { state: 'idle', label: '日常', description: '在这里，陪你慢慢向前。' },
  { state: 'study', label: '学习', description: '捧着书，一页一页慢慢读。' },
  { state: 'rest', label: '休息', description: '先睡一会儿，休息好了再出发。' },
  { state: 'celebrate', label: '结束', description: '为刚刚的努力，拍拍手。' },
]

export function CompanionPreview({ id }: { id: string }) {
  const [state, setState] = useState<CompanionState>('idle')
  const { season } = useAppearance()
  const animal = companions.find((item) => item.id === id) ?? companions[0]
  const pose = poses.find((item) => item.state === state)!
  return (
    <section className="companion-preview" aria-label="伙伴动作预览">
      <div className="companion-preview-info">
        <p className="section-kicker">伙伴动作预览</p>
        <h2>{animal.name}</h2>
        <p className="companion-preview-description" role="status">
          {state === 'idle'
            ? season === 'winter'
              ? animal.winterAction
              : season === 'summer'
                ? animal.summerAction
                : season === 'autumn'
                  ? animal.autumnAction
                  : animal.springAction
            : pose.description}
        </p>
        <div className="companion-preview-controls" role="group" aria-label="预览动作">
          {poses.map((item) => (
            <button
              key={item.state}
              type="button"
              aria-pressed={state === item.state}
              onClick={() => setState(item.state)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="companion-preview-note">
          切换看看小伙伴的动作，预览不会开始计时。动画跟随下方设置。
        </p>
      </div>
      <div className="companion-preview-stage">
        <Companion id={animal.id} state={state} preview />
      </div>
    </section>
  )
}
