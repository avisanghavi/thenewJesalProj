import { useEffect, useState } from 'react'
import { X, UploadCloud } from 'lucide-react'

interface UploadTranscriptModalProps {
  isOpen: boolean
  onClose: () => void
  onUpload: (file: File) => Promise<void>
}

export function UploadTranscriptModal({ isOpen, onClose, onUpload }: UploadTranscriptModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setFile(null)
      setError(null)
      setIsUploading(false)
    }
  }, [isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) {
      setError('Please choose a file to upload')
      return
    }
    try {
      setIsUploading(true)
      setError(null)
      await onUpload(file)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setIsUploading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md" role="dialog" aria-modal="true" aria-labelledby="upload-title">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 id="upload-title" className="text-xl font-semibold text-gray-900">Upload Transcript</h2>
          <button onClick={onClose} aria-label="Close modal" className="text-gray-400 hover:text-gray-600">
            <X size={22} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center">
            <UploadCloud className="mx-auto h-10 w-10 text-gray-400" />
            <p className="mt-2 text-sm text-gray-600">Drag and drop or choose a file</p>
            <p className="text-xs text-gray-500">Supported: TXT, PDF, DOCX, MD</p>
            <div className="mt-4">
              <label htmlFor="file-input" className="sr-only">Choose file</label>
              <input
                id="file-input"
                type="file"
                accept=".txt,.pdf,.doc,.docx,.md,.rtf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                aria-label="Choose transcript file"
              />
            </div>
            {file && (
              <p className="mt-3 text-sm text-gray-700">Selected: <span className="font-medium">{file.name}</span></p>
            )}
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">{error}</div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm bg-gray-100 text-gray-800 rounded-md hover:bg-gray-200">Cancel</button>
            <button type="submit" disabled={isUploading || !file} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50">
              {isUploading ? 'Uploading...' : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
} 