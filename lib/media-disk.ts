import { readFile, realpath, stat } from 'node:fs/promises'
import { isAbsolute, join, relative } from 'node:path'

// Only registered uploads from before the database migration can use this reader.
export async function readLegacyImage(url: string) {
  if (!/^\/uploads\/[a-z0-9_-]+\/[a-z0-9_.-]+\.(?:jpg|jpeg|png|webp|gif|svg)$/i.test(url)) throw Error('Unexpected legacy URL')
  const root = await realpath(join(process.cwd(), 'public', 'uploads'))
  const file = await realpath(join(root, url.slice('/uploads/'.length)))
  const location = relative(root, file)
  if (location.startsWith('..') || isAbsolute(location)) throw Error('Invalid legacy location')
  const info = await stat(file)
  if (!info.isFile() || info.size > 10 * 1024 * 1024) throw Error('Invalid legacy size')
  return readFile(file)
}
