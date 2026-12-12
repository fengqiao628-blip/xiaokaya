const speakers = new Set<string>()
const listeners = new Set<(busy: boolean) => void>()
export function voiceActivity(id: string, busy: boolean) {
  if(busy)speakers.add(id);else speakers.delete(id)
  for(const listener of listeners)listener(speakers.size>0)
}
export function watchVoiceActivity(listener: (busy:boolean)=>void) {
  listeners.add(listener);listener(speakers.size>0)
  return ()=>{listeners.delete(listener)}
}
