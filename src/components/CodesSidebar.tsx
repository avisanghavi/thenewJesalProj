import { Trash2, Plus } from 'lucide-react'
import { Code, Annotation } from '../types'

interface CodesSidebarProps {
  codes: Code[]
  annotations: Annotation[]
  activeCodeId: string
  onCodeSelect: (codeId: string) => void
  onCodeCreate: (name: string, color: string) => void
  onAnnotationDelete: (annotationId: string) => void
}

export function CodesSidebar({ 
  codes, 
  annotations, 
  activeCodeId, 
  onCodeSelect, 
  onCodeCreate,
  onAnnotationDelete 
}: CodesSidebarProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const formData = new FormData(form)
    const name = (formData.get('name') as string || '').trim()
    const color = formData.get('color') as string || '#ffdd57'
    
    if (name) {
      onCodeCreate(name, color)
      form.reset()
    }
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold mb-1">Codes</h2>
        <p className="text-xs text-gray-500 mb-3">Codes are specific to this project</p>
        
        {/* Code selector */}
        <div className="mb-3">
          <label htmlFor="code-select" className="block text-sm font-medium text-gray-700 mb-1">
            Active Code
          </label>
          <select
            id="code-select"
            value={activeCodeId}
            onChange={(e) => onCodeSelect(e.target.value)}
            className="w-full px-3 py-2 border rounded-md text-sm"
          >
            <option value="">Select a code</option>
            {codes.map(code => (
              <option key={code.id} value={code.id}>
                {code.name}
              </option>
            ))}
          </select>
        </div>

        {/* Add new code form */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <input
            name="name"
            type="text"
            placeholder="New code name"
            className="w-full px-3 py-2 border rounded-md text-sm"
            required
          />
          <div className="flex gap-2">
            <input
              name="color"
              type="color"
              defaultValue="#ffdd57"
              className="w-12 h-9 border rounded cursor-pointer"
              aria-label="Code color"
            />
            <button
              type="submit"
              className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 flex items-center justify-center gap-1"
            >
              <Plus size={16} />
              Add Code
            </button>
          </div>
        </form>
      </div>

      {/* Annotations list */}
      <div className="flex-1 overflow-y-auto p-4">
        <h3 className="text-sm font-medium text-gray-700 mb-3">Coded Text</h3>
        
        {annotations.length === 0 ? (
          <p className="text-sm text-gray-500">
            No coded text yet. Select text in the PDF and it will appear here.
          </p>
        ) : (
          <div className="space-y-3">
            {codes.map(code => {
              const codeAnnotations = annotations.filter(a => a.code_id === code.id)
              if (codeAnnotations.length === 0) return null

              return (
                <div key={code.id} className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: code.color || '#ffdd57' }}
                    />
                    <h4 className="font-medium text-sm">{code.name}</h4>
                    <span className="text-xs text-gray-500">
                      ({codeAnnotations.length})
                    </span>
                  </div>
                  
                  <div className="space-y-2">
                    {codeAnnotations.map(annotation => (
                      <div
                        key={annotation.id}
                        className="bg-gray-50 p-2 rounded text-sm group relative"
                      >
                        <p className="pr-8">"{annotation.quote}"</p>
                        <span className="text-xs text-gray-500">
                          Page {annotation.page_number}
                        </span>
                        <button
                          onClick={() => onAnnotationDelete(annotation.id)}
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-red-600 hover:text-red-700"
                          aria-label="Delete annotation"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
} 