import { ipcMain, dialog, nativeImage, type BrowserWindow, type IpcMainInvokeEvent } from 'electron'
import { decodeMemoryImage, writeMemoryImage } from './memory-image-files'

export function registerMemoryImageIpc(
  getWindow: () => BrowserWindow,
  validate: (event: IpcMainInvokeEvent) => void,
) {
  ipcMain.handle('memories:export-image', async (event, content: unknown, name: unknown) => {
    validate(event)
    const bytes = decodeMemoryImage(content)
    if (nativeImage.createFromBuffer(bytes).isEmpty()) throw Error('图片无法解码')
    const filename =
      (typeof name === 'string' ? name : '我的纪念卡')
        .replace(/[<>:"/\\|?*\x00-\x1f]/g, '_')
        .replace(/[. ]+$/g, '')
        .slice(0, 100) || '我的纪念卡'
    const result = await dialog.showSaveDialog(getWindow(), {
      title: '保存纪念卡图片',
      defaultPath: filename + '.png',
      filters: [{ name: 'PNG图片', extensions: ['png'] }],
    })
    if (result.canceled || !result.filePath) return null
    return writeMemoryImage(result.filePath, bytes)
  })
}
