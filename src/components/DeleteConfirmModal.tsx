import { useState, useEffect } from 'react'
import { AlertTriangle, X } from 'lucide-react'
import { Project } from '../types'

interface DeleteConfirmModalProps {
  isOpen: boolean
  project: Project | null
  onClose: () => void
  onConfirm: (projectId: string) => Promise<void>
}

export function DeleteConfirmModal({ isOpen, project, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [confirmName, setConfirmName] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset form when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setConfirmName('')
      setError(null)
    }
  }, [isOpen, project])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!project || confirmName !== project.name) {
      setError('Project name does not match')
      return
    }

    try {
      setIsDeleting(true)
      setError(null)
      await onConfirm(project.id)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete project')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
    }
  }

  if (!isOpen || !project) return null

  const isConfirmValid = confirmName === project.name

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div 
        className="bg-white rounded-lg shadow-xl w-full max-w-md"
        onKeyDown={handleKeyDown}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900">Delete Project</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close modal"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="mb-4">
            <p className="text-gray-700 mb-2">
              Are you sure you want to delete the project{' '}
              <span className="font-semibold">"{project.name}"</span>?
            </p>
            <p className="text-sm text-red-600 font-medium">
              This action cannot be undone. All project data will be permanently lost.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {/* Confirmation Input */}
            <div className="mb-6">
              <label htmlFor="confirm-name" className="block text-sm font-medium text-gray-700 mb-2">
                Type the project name to confirm deletion:
              </label>
              <input
                id="confirm-name"
                type="text"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={project.name}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                autoFocus
                disabled={isDeleting}
              />
              {confirmName && !isConfirmValid && (
                <p className="text-sm text-red-600 mt-1">Project name does not match</p>
              )}
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={isDeleting || !isConfirmValid}
              >
                {isDeleting ? 'Deleting...' : 'Delete Project'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
} 