import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDirectory = path.dirname(fileURLToPath(import.meta.url))
const publicDirectory = path.join(appDirectory, 'dist')
const port = Number(process.env.PORT) || 3000
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const server = createServer(async (request, response) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' })
    response.end('Method not allowed')
    return
  }

  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  } catch {
    response.writeHead(400)
    response.end('Bad request')
    return
  }

  const requestedPath = path.resolve(publicDirectory, `.${pathname}`)
  if (
    requestedPath !== publicDirectory &&
    !requestedPath.startsWith(`${publicDirectory}${path.sep}`)
  ) {
    response.writeHead(403)
    response.end('Forbidden')
    return
  }

  let filePath = requestedPath
  try {
    const requestedFile = await stat(filePath)
    if (requestedFile.isDirectory()) filePath = path.join(filePath, 'index.html')
    await stat(filePath)
  } catch {
    if (path.extname(pathname)) {
      response.writeHead(404)
      response.end('Not found')
      return
    }
    filePath = path.join(publicDirectory, 'index.html')
  }

  let fileInfo
  try {
    fileInfo = await stat(filePath)
    if (!fileInfo.isFile()) throw new Error('Requested path is not a file')
  } catch {
    response.writeHead(404)
    response.end('Not found')
    return
  }

  const isHtml = path.extname(filePath) === '.html'
  response.writeHead(200, {
    'Content-Length': fileInfo.size,
    'Content-Type': mimeTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
  })

  if (request.method === 'HEAD') {
    response.end()
    return
  }

  createReadStream(filePath).pipe(response)
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Frontend server listening on port ${port}`)
})
