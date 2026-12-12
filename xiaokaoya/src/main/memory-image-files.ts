import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

export function decodeMemoryImage(value: unknown) {
  if (
    typeof value !== 'string' ||
    value.length > 24 * 1024 * 1024 ||
    !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)
  )
    throw Error('纪念图片格式无效')
  const bytes = Buffer.from(value.slice(value.indexOf(',') + 1), 'base64')
  if (
    bytes.length < 33 ||
    !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    bytes.subarray(12, 16).toString() !== 'IHDR'
  )
    throw Error('纪念图片格式无效')
  const width = bytes.readUInt32BE(16),
    height = bytes.readUInt32BE(20)
  if (width < 100 || width > 1400 || height < 100 || height > 10000) throw Error('纪念图片尺寸无效')
  return bytes
}
export async function writeMemoryImage(file: string, bytes: Buffer) {
  const temp = path.join(path.dirname(file), `.xiaokaoya-memory-${crypto.randomUUID()}.tmp`)
  try {
    await fs.writeFile(temp, bytes, { flag: 'wx' })
    if (!(await fs.readFile(temp)).equals(bytes)) throw Error('图片写入校验失败')
    await fs.rename(temp, file)
    if (!(await fs.readFile(file)).equals(bytes)) throw Error('图片回读校验失败')
    return {
      path: file,
      savedAt: new Date().toISOString(),
      bytes: bytes.length,
      sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    }
  } finally {
    await fs.rm(temp, { force: true }).catch(() => {})
  }
}
