import * as pdfjsLib from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.js?url'

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker

export async function getSignedUrl(filePath: string, expiresInSeconds = 3600) {
  const { data, error } = await import('./supabase').then(m => m.supabase.storage.from('transcripts').createSignedUrl(filePath, expiresInSeconds))
  if ((error as any)) throw error
  return (data as any).signedUrl
}

export async function extractPdfText(signedUrl: string): Promise<string> {
  const loadingTask = pdfjsLib.getDocument(signedUrl)
  const pdf = await loadingTask.promise
  let text = ''
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const strings = (content.items as any[]).map((item: any) => ('str' in item ? (item as any).str : '')).filter(Boolean)
    text += strings.join(' ') + '\n\n'
  }
  return text
} 