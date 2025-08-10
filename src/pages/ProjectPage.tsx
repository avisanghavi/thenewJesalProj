import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, FolderOpen, FileText, Database, Gauge, Upload } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Project } from '../types'
import { useTranscripts } from '../hooks/useTranscripts'
import { UploadTranscriptModal } from '../components/UploadTranscriptModal'
import { PdfViewerModal } from '../components/PdfViewerModal'
import { Link as RouterLink } from 'react-router-dom'
import { Transcript } from '../types'

export default function ProjectPage() {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const [activeTranscript, setActiveTranscript] = useState<Transcript | null>(null)
  const { transcripts, uploadTranscript, deleteTranscript } = useTranscripts(projectId || null)

  useEffect(() => {
    async function load() {
      if (!projectId) return
      setLoading(true)
      const { data } = await supabase.from('projects').select('*').eq('id', projectId).single()
      setProject(data as Project)
      setLoading(false)
    }
    load()
  }, [projectId])

  const stats = useMemo(() => {
    const docCount = transcripts.length
    const totalBytes = transcripts.reduce((sum, t) => sum + (t.size_bytes || 0), 0)
    const totalMB = (totalBytes / (1024 * 1024)).toFixed(2)
    return { docCount, totalBytes, totalMB, codeCount: 0 }
  }, [transcripts])

  if (loading || !project) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <button onClick={() => navigate(-1)} className="inline-flex items-center text-sm text-gray-600 hover:text-gray-800">
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </button>
        <p className="mt-4 text-gray-600">Loading project...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <nav className="text-sm text-gray-500">
            <Link to="/" className="hover:text-gray-800">Projects</Link>
            <span className="mx-2">/</span>
            <span className="text-gray-900 font-medium">{project.name}</span>
          </nav>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center">
              <FolderOpen className="h-7 w-7 text-blue-600 mr-2" />
              <h1 className="text-xl font-semibold text-gray-900">{project.name}</h1>
            </div>
            <div>
              <button onClick={() => setIsUploadOpen(true)} className="inline-flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700">
                <Upload className="h-4 w-4 mr-1" /> Upload Transcript
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border p-4 flex items-center gap-3">
            <FileText className="h-6 w-6 text-blue-600" />
            <div>
              <div className="text-sm text-gray-500">Documents</div>
              <div className="text-lg font-semibold">{stats.docCount}</div>
            </div>
          </div>
          <div className="bg-white rounded-lg border p-4 flex items-center gap-3">
            <Gauge className="h-6 w-6 text-violet-600" />
            <div>
              <div className="text-sm text-gray-500">Codes</div>
              <div className="text-lg font-semibold">{stats.codeCount}</div>
            </div>
          </div>
          <div className="bg-white rounded-lg border p-4 flex items-center gap-3">
            <Database className="h-6 w-6 text-emerald-600" />
            <div>
              <div className="text-sm text-gray-500">Data Usage</div>
              <div className="text-lg font-semibold">{stats.totalMB} MB</div>
            </div>
          </div>
        </section>

        {/* Transcripts */}
        <section className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-gray-900">Transcripts</h2>
            <button onClick={() => setIsUploadOpen(true)} className="inline-flex items-center text-sm text-blue-600 hover:text-blue-700">
              <Upload className="h-4 w-4 mr-1" /> Upload
            </button>
          </div>
          {transcripts.length === 0 ? (
            <p className="text-sm text-gray-500">No transcripts yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {transcripts.map(t => (
                <li key={t.id} className="py-2 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button onClick={() => { setActiveTranscript(t); setViewerOpen(true) }} className="text-blue-600 hover:text-blue-700 text-sm">Open</button>
                    <RouterLink to={`/projects/${projectId}/transcripts/${t.id}`} className="text-violet-600 hover:text-violet-700 text-sm">Code</RouterLink>
                    <div>
                      <div className="font-medium text-gray-800">{t.file_name}</div>
                      <div className="text-xs text-gray-500">{(t.size_bytes || 0) / 1024 | 0} KB</div>
                    </div>
                  </div>
                  <button onClick={() => deleteTranscript(t.id)} className="text-sm text-red-600 hover:text-red-700">Delete</button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <UploadTranscriptModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} onUpload={async (file) => { await uploadTranscript(file) }} />
      <PdfViewerModal isOpen={viewerOpen} onClose={() => setViewerOpen(false)} transcript={activeTranscript} />
    </div>
  )
} 