import { it, expect } from 'vitest'
import fs from 'node:fs/promises'
import path from 'node:path'
import { decodeMemoryImage, writeMemoryImage } from '../../src/main/memory-image-files'
it('bounds PNG inputs before decoding and rejects non-image data', () => {
  expect(() => decodeMemoryImage('data:image/svg+xml;base64,AAAA')).toThrow('格式')
  const bytes = Buffer.alloc(33)
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes)
  bytes.write('IHDR', 12)
  bytes.writeUInt32BE(1200, 16)
  bytes.writeUInt32BE(1800, 20)
  expect(decodeMemoryImage('data:image/png;base64,' + bytes.toString('base64'))).toEqual(bytes)
  bytes.writeUInt32BE(999999, 20)
  expect(() => decodeMemoryImage('data:image/png;base64,' + bytes.toString('base64'))).toThrow(
    '尺寸',
  )
})
it('image write is read-back verified, replaces the chosen file, and failure leaves no temporary files', async () => {
  const root = path.resolve('.runtime/unit-safety')
  await fs.mkdir(root, { recursive: true })
  const dir = await fs.mkdtemp(path.join(root, 'memory-image-')),
    file = path.join(dir, '纪念.png'),
    bytes = Buffer.from('test image bytes')
  const result = await writeMemoryImage(file, bytes)
  expect(result.bytes).toBe(bytes.length)
  expect(await fs.readFile(file)).toEqual(bytes)
  await writeMemoryImage(file, Buffer.from('new image'))
  expect((await fs.readFile(file)).toString()).toBe('new image')
  await expect(writeMemoryImage(dir, bytes)).rejects.toThrow()
  expect((await fs.readdir(dir)).filter((n) => n.endsWith('.tmp'))).toEqual([])
  for (const name of await fs.readdir(dir)) await fs.unlink(path.join(dir, name))
  await fs.rmdir(dir)
})
