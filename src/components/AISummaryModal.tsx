import { useState, useEffect } from 'react'
import { X, Loader2, Sparkles, Download, FileText } from 'lucide-react'
import { Code, Annotation } from '../types'
import { generateAISummary } from '../lib/ai'

interface AISummaryModalProps {
  codes: Code[]
  annotations: Annotation[]
  transcriptName: string
  onClose: () => void
}

export function AISummaryModal({ codes, annotations, transcriptName, onClose }: AISummaryModalProps) {
  const [report, setReport] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    generateReport()
  }, [])

  const generateReport = async () => {
    try {
      setLoading(true)
      setError(null)

      // Group annotations by code name (not ID) for the AI
      const annotationsByCode = new Map<string, string[]>()
      
      annotations.forEach(annotation => {
        const code = codes.find(c => c.id === annotation.code_id)
        if (code && annotation.quote) {
          const existing = annotationsByCode.get(code.name) || []
          annotationsByCode.set(code.name, [...existing, annotation.quote])
        }
      })

      // Generate comprehensive report
      const generatedReport = await generateAISummary(
        codes.map(c => ({ name: c.name, color: c.color || '#ffdd57' })),
        annotationsByCode
      )
      
      setReport(generatedReport)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report')
    } finally {
      setLoading(false)
    }
  }

  const exportAsMarkdown = () => {
    const content = `# AI Analysis Report\n\n**Document:** ${transcriptName}\n**Generated:** ${new Date().toLocaleString()}\n\n---\n\n${report}`
    const blob = new Blob([content], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${transcriptName}-analysis-report.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportAsText = () => {
    const content = `AI Analysis Report\n\nDocument: ${transcriptName}\nGenerated: ${new Date().toLocaleString()}\n\n${'='.repeat(50)}\n\n${report}`
    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${transcriptName}-analysis-report.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Sparkles className="text-green-600" size={24} />
            <div>
              <h2 className="text-xl font-semibold">AI Analysis Report</h2>
              <p className="text-sm text-gray-600">{transcriptName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Close modal"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="animate-spin text-green-600 mb-4" size={48} />
              <p className="text-gray-600">Generating comprehensive analysis...</p>
              <p className="text-sm text-gray-500 mt-2">This may take a few moments</p>
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-600 mb-4">{error}</p>
              <button
                onClick={generateReport}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Try Again
              </button>
            </div>
          ) : (
            <>
              {/* Report Display */}
              <div className="prose prose-sm max-w-none">
                <div className="whitespace-pre-wrap">{report}</div>
              </div>

              {/* Export Options */}
              <div className="mt-8 pt-6 border-t">
                <h3 className="font-semibold mb-3">Export Report</h3>
                <div className="flex gap-3">
                  <button
                    onClick={exportAsMarkdown}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    <FileText size={18} />
                    Export as Markdown
                  </button>
                  <button
                    onClick={exportAsText}
                    className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    <Download size={18} />
                    Export as Text
                  </button>
                </div>
                <p className="text-sm text-gray-500 mt-3">
                  {report.includes('OpenAI API') ? 
                    'Using OpenAI for enhanced analysis' : 
                    'Using basic analysis. Add OpenAI API key for enhanced insights.'}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
} 