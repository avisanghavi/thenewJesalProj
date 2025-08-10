import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Annotation, Code, Transcript, Project } from '../types'
import { getSignedUrl } from '../lib/pdf'
import { SimplePdfViewer } from '../components/SimplePdfViewer'
import { CodesSidebar } from '../components/CodesSidebar'
import { AISummaryModal } from '../components/AISummaryModal'

export default function TranscriptCodingPage() {
  const { projectId, transcriptId } = useParams()
  const [project, setProject] = useState<Project | null>(null)
  const [transcript, setTranscript] = useState<Transcript | null>(null)
  const [signedUrl, setSignedUrl] = useState<string>('')
  const [codes, setCodes] = useState<Code[]>([])
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [activeCodeId, setActiveCodeId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showSummaryModal, setShowSummaryModal] = useState(false)

  // Reset active code when switching between transcripts
  useEffect(() => {
    setActiveCodeId('')
  }, [transcriptId])

  // Load data
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true)
        
        // Load project
        const { data: projectData, error: projectError } = await supabase
          .from('projects')
          .select('*')
          .eq('id', projectId)
          .single()
        
        if (projectError) throw projectError
        setProject(projectData)
        
        // Load transcript
        const { data: transcriptData, error: transcriptError } = await supabase
          .from('transcripts')
          .select('*')
          .eq('id', transcriptId)
          .single()
        
        if (transcriptError) throw transcriptError
        setTranscript(transcriptData)
        
        // Get signed URL
        const url = await getSignedUrl(transcriptData.file_path)
        setSignedUrl(url)
        
        // Load codes for this specific project
        const { data: codesData, error: codesError } = await supabase
          .from('codes')
          .select('*')
          .eq('project_id', projectId)
          .order('name')
        
        if (codesError) throw codesError
        setCodes(codesData || [])
        
        // Load annotations for this specific transcript
        const { data: annotationsData, error: annotationsError } = await supabase
          .from('annotations')
          .select('*')
          .eq('transcript_id', transcriptId)
          .order('created_at', { ascending: false })
        
        if (annotationsError) throw annotationsError
        setAnnotations(annotationsData || [])
        
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [projectId, transcriptId])

  // Handle text selection
  const handleTextSelected = async (text: string, pageNumber: number) => {
    if (!activeCodeId) {
      alert('Please select a code first')
      return
    }
    
    try {
      const { data, error } = await supabase
        .from('annotations')
        .insert({
          transcript_id: transcriptId,
          code_id: activeCodeId,
          page_number: pageNumber,
          quote: text
        })
        .select()
        .single()
      
      if (error) throw error
      setAnnotations([data, ...annotations])
    } catch (err) {
      console.error('Failed to create annotation:', err)
    }
  }

  // Create new code for this project
  const handleCodeCreate = async (name: string, color: string) => {
    try {
      const { data, error } = await supabase
        .from('codes')
        .insert({
          project_id: projectId,
          name,
          color
        })
        .select()
        .single()
      
      if (error) throw error
      setCodes([...codes, data])
      // Auto-select newly created code
      setActiveCodeId(data.id)
    } catch (err) {
      console.error('Failed to create code:', err)
    }
  }

  // Delete annotation
  const handleAnnotationDelete = async (annotationId: string) => {
    try {
      const { error } = await supabase
        .from('annotations')
        .delete()
        .eq('id', annotationId)
      
      if (error) throw error
      setAnnotations(annotations.filter(a => a.id !== annotationId))
    } catch (err) {
      console.error('Failed to delete annotation:', err)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    )
  }

  if (error || !transcript || !project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-red-600">{error || 'Transcript not found'}</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              to={`/projects/${projectId}`}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft size={20} />
              Back to Project
            </Link>
            <div className="text-gray-400">|</div>
            <div>
              <h1 className="text-xl font-semibold">{transcript.file_name}</h1>
              <p className="text-sm text-gray-600">Project: {project.name}</p>
            </div>
          </div>
          
          {/* Generate Summary Button */}
          <button
            onClick={() => setShowSummaryModal(true)}
            disabled={annotations.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          >
            <FileText size={18} />
            Generate AI Report
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex h-[calc(100vh-73px)]">
        {/* PDF Viewer - Left side */}
        <div className="flex-1 border-r">
          <SimplePdfViewer
            url={signedUrl}
            onTextSelected={handleTextSelected}
          />
        </div>

        {/* Codes Sidebar - Right side */}
        <div className="w-96">
          <CodesSidebar
            codes={codes}
            annotations={annotations}
            activeCodeId={activeCodeId}
            onCodeSelect={setActiveCodeId}
            onCodeCreate={handleCodeCreate}
            onAnnotationDelete={handleAnnotationDelete}
          />
        </div>
      </div>

      {/* AI Summary Modal */}
      {showSummaryModal && (
        <AISummaryModal
          codes={codes}
          annotations={annotations}
          transcriptName={transcript.file_name}
          onClose={() => setShowSummaryModal(false)}
        />
      )}
    </div>
  )
} 