import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import sharp from 'sharp'

// Called only inside the isolated PostgreSQL schema created by smoke-release.
export async function checkMedia({ env, base, staff, customer, other, request, prisma }) {
  const peer = 'http://127.0.0.1:39174'
  const second = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', '39174'], {
    env: { ...env, NEXTAUTH_URL: peer }, stdio: ['ignore', 'ignore', 'inherit'],
  })
  const image = () => sharp({ create: { width: 400, height: 240, channels: 4, background: '#63a3bd88' } })
  const png = await image().png({ compressionLevel: 0 }).toBuffer()
  const webp = await image().withMetadata().withExifMerge({ IFD0: { ImageDescription: 'A'.repeat(2048) } }).webp({ quality: 100 }).toBuffer()
  const jpeg = await image().withMetadata({ orientation: 6 }).jpeg({ quality: 100 }).toBuffer()
  const upload = async (host, cookie, path, files) => {
    const body = new FormData()
    for (const [bytes, type, ext] of files) body.append('files', new Blob([bytes], { type }), 'sample.' + ext)
    return fetch(host + path, { method: 'POST', headers: { cookie }, body })
  }
  const read = async (url, cookie) => fetch(peer + url, { headers: cookie ? { cookie } : {} })
  const optimize = (cookie, id, action, stats) => request('/api/account/media/optimize', {
    cookie, method: 'POST', body: { ...stats, id, action },
  })
  const pngFile = [png, 'image/png', 'png']
  try {
    for (let i = 0; i < 100 && second.exitCode === null; i++) {
      if ((await read('/api/auth/session').catch(() => null))?.ok) break
      await delay(150)
    }
    assert.equal(second.exitCode, null)
    const site = await upload(peer, staff, '/api/admin/media', [pngFile])
    assert.equal(site.status, 201)
    const [logo] = (await site.json()).items
    const original = await request(logo.url)
    assert.deepEqual(Buffer.from(await original.arrayBuffer()), png)
    assert.equal((await request('/api/admin/media', { cookie: customer })).status, 403)
    const bad = await upload(base, customer, '/api/account/upload', [pngFile, [jpeg, 'image/png', 'png']])
    assert.equal(bad.status, 400)
    assert.equal((await (await read('/api/account/media', customer)).json()).total, 0)
    const response = await upload(base, customer, '/api/account/upload', [pngFile, [jpeg, 'image/jpeg', 'jpg'], [webp, 'image/webp', 'webp']])
    assert.equal(response.status, 201)
    const [photo, portrait, web] = (await response.json()).items
    assert.deepEqual(Buffer.from(await (await read(photo.url, customer)).arrayBuffer()), png)
    for (const cookie of [undefined, other, staff]) assert.equal((await read(photo.url, cookie)).status, 404)
    assert.equal((await (await read('/api/account/media', other)).json()).folders.length, 0)
    assert.equal((await (await read('/api/admin/media', staff)).json()).items.some(x => x.id === photo.id), false)
    for (const [path, cookie] of [['account', other], ['admin', staff]]) {
      const url = '/api/' + path + '/media/' + photo.id
      assert.equal((await request(url, { method: 'PATCH', cookie, body: { title: 'Changed' } })).status, 404)
      assert.equal((await request(url, { method: 'DELETE', cookie })).status, 404)
    }
    assert.equal((await optimize(other, photo.id, 'analyze')).status, 404)
    const before = await (await optimize(customer, photo.id, 'analyze')).json()
    assert(before.after < before.before)
    const copy = await (await optimize(customer, photo.id, 'copy', before)).json()
    assert(copy.savedId && copy.savedId !== photo.id)
    assert.deepEqual(Buffer.from(await (await read(photo.url, customer)).arrayBuffer()), png)
    const changed = await optimize(customer, photo.id, 'replace', before)
    assert.equal(changed.status, 200)
    const compressed = Buffer.from(await (await read(photo.url, customer)).arrayBuffer())
    assert.equal(compressed.length, before.after)
    const info = await sharp(compressed).metadata()
    assert.deepEqual([info.format, info.width, info.height, info.hasAlpha], ['png', 400, 240, true])
    assert.equal((await optimize(customer, photo.id, 'replace', before)).status, 409)
    const stats = await (await optimize(customer, portrait.id, 'analyze')).json()
    assert.equal(stats.format, 'jpeg')
    assert.equal((await optimize(customer, portrait.id, 'replace', stats)).status, 200)
    const jpg = await sharp(Buffer.from(await (await read(portrait.url, customer)).arrayBuffer())).metadata()
    assert.deepEqual([jpg.format, jpg.orientation], ['jpeg', 6])
    const webStats = await (await optimize(customer, web.id, 'analyze')).json()
    assert.equal(webStats.format, 'webp')
    assert(webStats.after < webStats.before)
    assert.equal((await optimize(customer, web.id, 'replace', webStats)).status, 200)
    assert.equal((await sharp(Buffer.from(await (await read(web.url, customer)).arrayBuffer())).metadata()).format, 'webp')
    const edit = await request('/api/account/media/' + web.id, {
      cookie: customer, method: 'PATCH', body: { folder: 'New folder', title: 'Unique test', ownerId: 'untrusted' },
    })
    assert.equal(edit.status, 200)
    const filtered = await (await read('/api/account/media?folder=new-folder&q=Unique', customer)).json()
    assert.equal(filtered.total, 1)
    assert.equal(filtered.items[0].url, web.url)
    assert.equal((await read(web.url, customer)).status, 200)
    assert.equal((await read(web.url, other)).status, 404)
    const small = await (await optimize(customer, photo.id, 'analyze')).json()
    assert.equal(small.before, small.after)
    assert.equal((await optimize(customer, photo.id, 'replace', small)).status, 409)
    const listing = { title: 'Photo fixture', address: 'Sample', priceMin: 1000, mediaIds: [photo.id] }
    const submit = (cookie, body) => request('/api/account/properties', { cookie, method: 'POST', body })
    assert.equal((await submit(other, listing)).status, 403)
    assert.equal((await submit(customer, { ...listing, mediaIds: [logo.id] })).status, 403)
    const posted = await submit(customer, listing)
    assert.equal(posted.status, 201)
    const { item } = await posted.json()
    assert.equal((await request('/api/account/properties/' + item.id, {
      cookie: customer, method: 'PATCH', body: { mediaIds: [logo.id] },
    })).status, 403)
    assert.equal((await read(photo.url, staff)).status, 200)
    assert.equal((await read(photo.url)).status, 404)
    const remove = id => request('/api/account/media/' + id + '?force=1', { cookie: customer, method: 'DELETE' })
    assert.equal((await remove(photo.id)).status, 409)
    await prisma.property.update({ where: { id: item.id }, data: { isPublished: true } })
    assert.equal((await read(photo.url)).status, 200)
    await prisma.property.delete({ where: { id: item.id } })
    assert.equal((await read(photo.url)).status, 404)
    assert.equal((await remove(photo.id)).status, 200)
    assert.equal(await prisma.mediaContent.count({ where: { assetId: photo.id } }), 0)
    assert.equal((await read(photo.url, customer)).status, 404)
    console.log('PASS shared media across two Next servers, permissions, formats, copy, replace and listing visibility')
  } finally {
    if (second.exitCode === null) {
      const exited = new Promise(resolve => second.once('exit', resolve))
      second.kill()
      await exited
    }
  }
}
