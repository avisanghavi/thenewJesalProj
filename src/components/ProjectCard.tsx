import { useState } from 'react'
import { Calendar, Edit3, Trash2, Check, X, Upload, FileText, Trash } from 'lucide-react'
import { Project } from '../types'
import { useTranscripts } from '../hooks/useTranscripts'
import { UploadTranscriptModal } from './UploadTranscriptModal'

interface ProjectCardProps {
  project: Project
  onUpdate: (id: string, updates: Partial<Pick<Project, 'name' | 'description'>>) => Promise<void>
  onDelete: (id: string) => void
}

export function ProjectCard({ project, onUpdate, onDelete }: ProjectCardProps) {
  const [isEditingName, setIsEditingName] = useState(false)
  const [isEditingDescription, setIsEditingDescription] = useState(false)
  const [editName, setEditName] = useState(project.name)
  const [editDescription, setEditDescription] = useState(project.description || '')
  const [updating, setUpdating] = useState(false)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const { transcripts, loading: transcriptsLoading, uploadTranscript, deleteTranscript } = useTranscripts(project.id)

  const handleNameEdit = async () => {
    if (editName.trim() === project.name) {
      setIsEditingName(false)
      return
    }

    try {
      setUpdating(true)
      await onUpdate(project.id, { name: editName.trim() })
      setIsEditingName(false)
    } catch (error) {
      setEditName(project.name)
    } finally {
      setUpdating(false)
    }
  }

  const handleDescriptionEdit = async () => {
    if (editDescription.trim() === (project.description || '')) {
      setIsEditingDescription(false)
      return
    }

    try {
      setUpdating(true)
      await onUpdate(project.id, { description: editDescription.trim() })
      setIsEditingDescription(false)
    } catch (error) {
      setEditDescription(project.description || '')
    } finally {
      setUpdating(false)
    }
  }

  const cancelNameEdit = () => {
    setEditName(project.name)
    setIsEditingName(false)
  }

  const cancelDescriptionEdit = () => {
    setEditDescription(project.description || '')
    setIsEditingDescription(false)
  }

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 p-6">
      {/* Project Name */}
      <div className="mb-3">
        {isEditingName ? (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNameEdit()
                if (e.key === 'Escape') cancelNameEdit()
              }}
              onBlur={handleNameEdit}
              maxLength={255}
              className="flex-1 text-lg font-semibold text-gray-900 border-b-2 border-blue-500 focus:outline-none bg-transparent"
              placeholder="Project name"
              aria-label="Project name"
              autoFocus
              disabled={updating}
            />
            <button
              onClick={handleNameEdit}
              className="text-green-600 hover:text-green-700 disabled:opacity-50"
              title="Save name"
              aria-label="Save name"
              disabled={updating}
            >
              <Check size={16} />
            </button>
            <button
              onClick={cancelNameEdit}
              className="text-red-600 hover:text-red-700 disabled:opacity-50"
              title="Cancel"
              aria-label="Cancel"
              disabled={updating}
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <h3
              className="text-lg font-semibold text-gray-900 cursor-pointer hover:text-blue-600 transition-colors"
              onClick={() => setIsEditingName(true)}
            >
              {project.name}
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsEditingName(true)}
                className="text-gray-400 hover:text-blue-600 transition-colors"
                title="Edit name"
                aria-label="Edit name"
              >
                <Edit3 size={16} />
              </button>
              <button
                onClick={() => onDelete(project.id)}
                className="text-gray-400 hover:text-red-600 transition-colors"
                title="Delete project"
                aria-label="Delete project"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Project Description */}
      <div className="mb-4">
        {isEditingDescription ? (
          <div className="space-y-2">
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && e.metaKey) handleDescriptionEdit()
                if (e.key === 'Escape') cancelDescriptionEdit()
              }}
              onBlur={handleDescriptionEdit}
              placeholder="Add a description..."
              rows={3}
              className="w-full text-gray-600 border border-gray-300 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              autoFocus
              disabled={updating}
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleDescriptionEdit}
                className="text-green-600 hover:text-green-700 disabled:opacity-50"
                title="Save description"
                aria-label="Save description"
                disabled={updating}
              >
                <Check size={16} />
              </button>
              <button
                onClick={cancelDescriptionEdit}
                className="text-red-600 hover:text-red-700 disabled:opacity-50"
                title="Cancel"
                aria-label="Cancel"
                disabled={updating}
              >
                <X size={16} />
              </button>
              <span className="text-xs text-gray-500 ml-auto">
                Cmd+Enter to save, Esc to cancel
              </span>
            </div>
          </div>
        ) : (
          <p
            className="text-gray-600 cursor-pointer hover:text-gray-800 transition-colors min-h-[1.5rem]"
            onClick={() => setIsEditingDescription(true)}
          >
            {project.description || (
              <span className="italic text-gray-400">Click to add description...</span>
            )}
          </p>
        )}
      </div>

      {/* Transcripts Section */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-gray-800">Transcripts</h4>
          <button
            onClick={() => setIsUploadOpen(true)}
            className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
            title="Upload transcript"
            aria-label="Upload transcript"
          >
            <Upload size={16} /> Upload
          </button>
        </div>
        {transcriptsLoading ? (
          <p className="text-sm text-gray-500">Loading transcripts...</p>
        ) : transcripts.length === 0 ? (
          <p className="text-sm text-gray-500">No transcripts yet.</p>
        ) : (
          <ul className="space-y-2">
            {transcripts.map(t => (
              <li key={t.id} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText size={16} className="text-gray-400 flex-shrink-0" />
                  <span className="truncate" title={t.file_name}>{t.file_name}</span>
                </div>
                <button
                  onClick={() => deleteTranscript(t.id)}
                  className="text-gray-400 hover:text-red-600"
                  title="Delete transcript"
                  aria-label="Delete transcript"
                >
                  <Trash size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Created Date */}
      <div className="flex items-center text-sm text-gray-500">
        <Calendar size={14} className="mr-1" />
        <span>Created {new Date(project.created_at).toLocaleDateString()}</span>
      </div>

      <UploadTranscriptModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUpload={async (file) => {
          await uploadTranscript(file)
        }}
      />
    </div>
  )
} 