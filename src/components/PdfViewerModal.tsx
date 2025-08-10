import { useEffect, useState } from 'react'
import { X, Download } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Transcript } from '../types'

interface PdfViewerModalProps {
  isOpen: boolean
  onClose: () => void
  transcript: Transcript | null
}

export function PdfViewerModal({ isOpen, onClose, transcript }: PdfViewerModalProps) {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    async function load() {
      setUrl(null)
      setError(null)
      if (!isOpen || !transcript) return
      try {
        setLoading(true)
        const { data, error } = await supabase.storage
          .from('transcripts')
          .createSignedUrl(transcript.file_path, 60 * 60)
        if (error) throw error
        setUrl(data?.signedUrl || null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load file URL')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [isOpen, transcript])

  if (!isOpen || !transcript) return null

  const isPdf = (transcript.mime_type || '').toLowerCase().includes('pdf') || transcript.file_name.toLowerCase().endsWith('.pdf')

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900 truncate">{transcript.file_name}</h2>
          <div className="flex items-center gap-2">
            {url && (
              <a
                href={url}
                download
                className="inline-flex items-center px-3 py-1.5 text-sm bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200"
              >
                <Download className="h-4 w-4 mr-1" /> Download
              </a>
            )}
            <button onClick={onClose} aria-label="Close" className="text-gray-500 hover:text-gray-700">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-gray-50">
          {loading && (
            <div className="h-full w-full flex items-center justify-center text-gray-600">Loading…</div>
          )}
          {error && (
            <div className="p-4 text-red-600">{error}</div>
          )}
          {!loading && !error && url && (
            isPdf ? (
              <iframe title="PDF viewer" src={url} className="w-full h-full" />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-gray-600 p-6 text-center">
                Preview not available. Use Download to open this file.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
} 