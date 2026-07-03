import mammoth from 'mammoth'

/** Oneshot: plain documents only — no EPUB (use series bulk import for that). */
export const ONESHOT_DOCUMENT_ACCEPT =
  '.txt,.docx,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export async function importOneshotDocument(file: File): Promise<string> {
  const name = file.name.toLowerCase()

  if (name.endsWith('.txt') || file.type === 'text/plain') {
    return file.text()
  }

  if (name.endsWith('.docx') || file.type.includes('wordprocessingml')) {
    const buffer = await file.arrayBuffer()
    const result = await mammoth.extractRawText({ arrayBuffer: buffer })
    const text = result.value.trim()
    if (!text) throw new Error('Document is empty or could not be read')
    return text
  }

  if (name.endsWith('.doc')) {
    throw new Error('Legacy .doc is not supported. Save as .docx or .txt')
  }

  throw new Error('Unsupported file. Use .txt or .docx')
}
