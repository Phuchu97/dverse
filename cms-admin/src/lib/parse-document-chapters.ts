import JSZip from 'jszip'
import * as pdfjs from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

export type ParsedChapterDraft = {
  index: number
  title: string
  content: string
  selected: boolean
}

export const SERIES_BULK_IMPORT_ACCEPT =
  '.epub,.pdf,application/epub+zip,application/pdf'

type TocEntry = { label: string; href: string }

export async function parseSeriesBulkDocument(
  file: File,
  onParseProgress?: (percent: number, message: string) => void
): Promise<ParsedChapterDraft[]> {
  const name = file.name.toLowerCase()
  onParseProgress?.(5, 'Reading file…')

  if (name.endsWith('.epub') || file.type === 'application/epub+zip') {
    return parseEpubChapters(file, onParseProgress)
  }

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePdfChapters(file, onParseProgress)
  }

  throw new Error('Unsupported file. Use .epub or .pdf for series import')
}

async function parseEpubChapters(
  file: File,
  onParseProgress?: (percent: number, message: string) => void
): Promise<ParsedChapterDraft[]> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer())
  onParseProgress?.(15, 'Parsing EPUB structure…')

  const containerXml = await zip.file('META-INF/container.xml')?.async('text')
  if (!containerXml) throw new Error('Invalid EPUB: missing container.xml')

  const opfPath = readXmlAttribute(containerXml, 'rootfile', 'full-path')
  if (!opfPath) throw new Error('Invalid EPUB: cannot find package document')

  const opfXml = await zip.file(opfPath)?.async('text')
  if (!opfXml) throw new Error('Invalid EPUB: package document not found')

  const opfDir = opfPath.includes('/')
    ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1)
    : ''
  const manifest = readManifest(opfXml)
  const spineIds = readSpine(opfXml)

  let toc = await readEpubToc(zip, opfXml, manifest, opfDir)
  onParseProgress?.(35, 'Extracting chapter text…')

  if (toc.length) {
    const chapters: ParsedChapterDraft[] = []
    for (let i = 0; i < toc.length; i++) {
      const entry = toc[i]
      const content = await extractHrefText(zip, opfPath, entry.href)
      if (!content.trim()) continue
      chapters.push({
        index: chapters.length + 1,
        title: entry.label.trim() || `Chapter ${chapters.length + 1}`,
        content,
        selected: true,
      })
      onParseProgress?.(
        35 + Math.round(((i + 1) / toc.length) * 55),
        `Chapter ${i + 1} of ${toc.length}`
      )
    }
    if (chapters.length) return chapters
  }

  if (!spineIds.length) throw new Error('EPUB has no readable content')

  const chapters: ParsedChapterDraft[] = []
  for (let i = 0; i < spineIds.length; i++) {
    const href = manifest.get(spineIds[i])
    if (!href) continue
    const content = await extractHrefText(zip, opfPath, href)
    if (!content.trim()) continue
    chapters.push({
      index: chapters.length + 1,
      title: `Chapter ${chapters.length + 1}`,
      content,
      selected: true,
    })
    onParseProgress?.(
      35 + Math.round(((i + 1) / spineIds.length) * 55),
      `Section ${i + 1} of ${spineIds.length}`
    )
  }

  if (!chapters.length) throw new Error('Could not extract text from EPUB')
  return chapters
}

async function readEpubToc(
  zip: JSZip,
  opfXml: string,
  manifest: Map<string, string>,
  opfDir: string
): Promise<TocEntry[]> {
  const navHref = findNavHref(opfXml, manifest)
  if (navHref) {
    const path = resolveRelativePath(opfDir, navHref)
    const navHtml = await readZipText(zip, path)
    if (navHtml) {
      const fromNav = readHtmlNavToc(navHtml)
      if (fromNav.length) return fromNav
    }
  }

  const ncxHref = [...manifest.values()].find((h) =>
    h.toLowerCase().endsWith('.ncx')
  )
  if (ncxHref) {
    const path = resolveRelativePath(opfDir, ncxHref)
    const ncxXml = await readZipText(zip, path)
    if (ncxXml) {
      const fromNcx = readNcxToc(ncxXml)
      if (fromNcx.length) return fromNcx
    }
  }

  return []
}

function findNavHref(
  opfXml: string,
  manifest: Map<string, string>
): string | null {
  const doc = new DOMParser().parseFromString(opfXml, 'application/xml')
  const items = doc.querySelectorAll('manifest item, package manifest item')
  for (const item of items) {
    const props = item.getAttribute('properties') ?? ''
    if (props.includes('nav')) {
      return item.getAttribute('href')
    }
  }
  for (const href of manifest.values()) {
    if (/nav\.xhtml?$/i.test(href)) return href
  }
  return null
}

function readHtmlNavToc(html: string): TocEntry[] {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const nav =
    doc.querySelector('nav[epub\\:type="toc"]') ??
    doc.querySelector('nav[*|type="toc"]') ??
    doc.querySelector('nav#toc') ??
    doc.querySelector('nav')

  if (!nav) return []

  const entries: TocEntry[] = []
  nav.querySelectorAll('a[href]').forEach((anchor) => {
    const href = anchor.getAttribute('href')
    const label = anchor.textContent?.trim()
    if (href && label) entries.push({ label, href: href.split('#')[0] })
  })
  return dedupeToc(entries)
}

function readNcxToc(ncxXml: string): TocEntry[] {
  const doc = new DOMParser().parseFromString(ncxXml, 'application/xml')
  const entries: TocEntry[] = []
  doc.querySelectorAll('navPoint').forEach((point) => {
    const label = point.querySelector('navLabel text')?.textContent?.trim()
    const href = point
      .querySelector('content')
      ?.getAttribute('src')
      ?.split('#')[0]
    if (label && href) entries.push({ label, href })
  })
  return dedupeToc(entries)
}

function dedupeToc(entries: TocEntry[]): TocEntry[] {
  const seen = new Set<string>()
  return entries.filter((e) => {
    const key = `${e.href}::${e.label}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

async function extractHrefText(
  zip: JSZip,
  opfPath: string,
  href: string
): Promise<string> {
  const path = resolveRelativePath(opfPath, href)
  const raw = await readZipText(zip, path)
  return raw ? htmlToPlainText(raw) : ''
}

async function readZipText(zip: JSZip, path: string): Promise<string | null> {
  const entry =
    zip.file(path) ??
    zip.file(decodeURIComponent(path)) ??
    findZipFile(zip, path)
  if (!entry) return null
  return entry.async('text')
}

async function parsePdfChapters(
  file: File,
  onParseProgress?: (percent: number, message: string) => void
): Promise<ParsedChapterDraft[]> {
  const data = new Uint8Array(await file.arrayBuffer())
  const pdf = await pdfjs.getDocument({ data }).promise
  const pageTexts: string[] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
    pageTexts.push(text)
    onParseProgress?.(
      10 + Math.round((i / pdf.numPages) * 40),
      `Page ${i} of ${pdf.numPages}`
    )
  }

  onParseProgress?.(55, 'Detecting chapters…')
  const fullText = pageTexts.join('\n\n')
  const split = splitTextIntoChapters(fullText)

  onParseProgress?.(90, 'Finalizing…')
  return split.map((ch, i) => ({
    index: i + 1,
    title: ch.title,
    content: ch.content,
    selected: true,
  }))
}

const CHAPTER_HEADING =
  /(?:^|\n)\s*(?:(?:第\s*[0-9０-９一二三四五六七八九十百千]+|[0-9０-９]+)\s*[章话回节]|(?:chương|chapter)\s*[0-9０-９ivxlcdm]+)\s*[:：.\-–—]?\s*(.*?)\s*(?:\n|$)/gim

function splitTextIntoChapters(
  text: string
): { title: string; content: string }[] {
  const matches = [...text.matchAll(CHAPTER_HEADING)]
  if (matches.length < 2) {
    const trimmed = text.trim()
    if (!trimmed) throw new Error('PDF contains no extractable text')
    return [{ title: 'Chapter 1', content: trimmed }]
  }

  const chapters: { title: string; content: string }[] = []
  for (let i = 0; i < matches.length; i++) {
    const match = matches[i]
    const start = match.index ?? 0
    const end =
      i + 1 < matches.length
        ? (matches[i + 1].index ?? text.length)
        : text.length
    const slice = text.slice(start, end).trim()
    const headingLine = match[0].trim()
    const subtitle = match[1]?.trim()
    const title = subtitle
      ? `${headingLine.split('\n').pop()?.trim() ?? headingLine}: ${subtitle}`
      : headingLine.replace(/\n/g, ' ')
    const body = slice.replace(match[0], '').trim()
    if (body) chapters.push({ title: title.slice(0, 200), content: body })
  }

  if (!chapters.length) {
    return [{ title: 'Chapter 1', content: text.trim() }]
  }
  return chapters
}

function readXmlAttribute(
  xml: string,
  tag: string,
  attr: string
): string | null {
  const doc = new DOMParser().parseFromString(xml, 'application/xml')
  if (doc.querySelector('parsererror')) return null
  const el = doc.getElementsByTagName(tag)[0]
  return el?.getAttribute(attr) ?? null
}

function readManifest(opfXml: string): Map<string, string> {
  const doc = new DOMParser().parseFromString(opfXml, 'application/xml')
  const manifest = new Map<string, string>()
  doc
    .querySelectorAll('manifest item, package manifest item')
    .forEach((item) => {
      const id = item.getAttribute('id')
      const href = item.getAttribute('href')
      if (id && href) manifest.set(id, href)
    })
  return manifest
}

function readSpine(opfXml: string): string[] {
  const doc = new DOMParser().parseFromString(opfXml, 'application/xml')
  const ids: string[] = []
  doc
    .querySelectorAll('spine itemref, package spine itemref')
    .forEach((item) => {
      const idref = item.getAttribute('idref')
      if (idref) ids.push(idref)
    })
  return ids
}

function resolveRelativePath(basePath: string, href: string): string {
  const baseDir = basePath.includes('/')
    ? basePath.slice(0, basePath.lastIndexOf('/') + 1)
    : ''
  const parts = (baseDir + href).split('/')
  const resolved: string[] = []
  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') resolved.pop()
    else resolved.push(part)
  }
  return resolved.join('/')
}

function findZipFile(zip: JSZip, path: string): JSZip.JSZipObject | null {
  const normalized = path.replace(/\\/g, '/')
  const match = Object.keys(zip.files).find(
    (key) => key.replace(/\\/g, '/') === normalized
  )
  return match ? zip.file(match) : null
}

function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script, style, nav').forEach((el) => el.remove())
  return (doc.body?.textContent ?? '')
    .replace(/\u00a0/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
