import { useEffect, useRef, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

interface SimplePdfViewerProps {
  url: string
  onTextSelected: (text: string, pageNumber: number) => void
}

export function SimplePdfViewer({ url, onTextSelected }: SimplePdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [pdf, setPdf] = useState<pdfjs.PDFDocumentProxy | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(0)
  const [scale, setScale] = useState(1.5)
  const [loading, setLoading] = useState(false)

  // Load PDF
  useEffect(() => {
    let cancelled = false
    pdfjs.getDocument(url).promise.then(doc => {
      if (!cancelled) {
        setPdf(doc)
        setTotalPages(doc.numPages)
      }
    }).catch(err => {
      console.error('Failed to load PDF:', err)
    })
    return () => { cancelled = true }
  }, [url])

  // Render current page
  useEffect(() => {
    if (!pdf || !containerRef.current) return

    const container = containerRef.current
    let renderTask: pdfjs.RenderTask | null = null
    let mounted = true
    
    setLoading(true)
    container.innerHTML = ''

    pdf.getPage(currentPage).then(async page => {
      if (!mounted) return
      
      const viewport = page.getViewport({ scale })
      
      // Create page container with scale factor CSS variable
      const pageDiv = document.createElement('div')
      pageDiv.style.position = 'relative'
      pageDiv.style.width = viewport.width + 'px'
      pageDiv.style.height = viewport.height + 'px'
      pageDiv.style.margin = '0 auto'
      pageDiv.style.backgroundColor = 'white'
      pageDiv.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)'
      // Set the required --scale-factor CSS variable
      pageDiv.style.setProperty('--scale-factor', scale.toString())
      container.appendChild(pageDiv)

      // Render PDF to canvas
      const canvas = document.createElement('canvas')
      const context = canvas.getContext('2d')!
      const outputScale = window.devicePixelRatio || 1
      canvas.width = Math.floor(viewport.width * outputScale)
      canvas.height = Math.floor(viewport.height * outputScale)
      canvas.style.width = viewport.width + 'px'
      canvas.style.height = viewport.height + 'px'
      canvas.style.position = 'absolute'
      canvas.style.top = '0'
      canvas.style.left = '0'
      
      // Scale canvas context to match device pixel ratio
      context.scale(outputScale, outputScale)
      
      pageDiv.appendChild(canvas)

      const renderContext = {
        canvasContext: context,
        viewport: viewport
      }
      
      renderTask = page.render(renderContext)
      
      try {
        await renderTask.promise
        if (!mounted) return
        
        // Create text layer container
        const textLayerDiv = document.createElement('div')
        textLayerDiv.className = 'textLayer'
        // Also set scale factor on text layer div
        textLayerDiv.style.setProperty('--scale-factor', scale.toString())
        pageDiv.appendChild(textLayerDiv)

        // Get text content
        const textContent = await page.getTextContent()
        
        // Use PDF.js's renderTextLayer for accurate text positioning
        const textLayerRenderTask = pdfjs.renderTextLayer({
          textContentSource: textContent,
          container: textLayerDiv,
          viewport: viewport,
          textDivs: []
        })
        
        await textLayerRenderTask.promise
        
        // Wait a bit for the text layer to settle
        await new Promise(resolve => setTimeout(resolve, 100))
        
        if (!mounted) return

        // Ensure all text is selectable
        const textSpans = textLayerDiv.querySelectorAll('span')
        textSpans.forEach(span => {
          // Remove any inline styles that might interfere
          span.style.userSelect = 'text'
          span.style.cursor = 'text'
          // Force color to be transparent
          span.style.color = 'transparent'
        })

        // Handle text selection with debouncing
        let selectionTimeout: NodeJS.Timeout | null = null
        
        const handleMouseUp = () => {
          // Clear any existing timeout
          if (selectionTimeout) {
            clearTimeout(selectionTimeout)
          }
          
          // Debounce the selection handling
          selectionTimeout = setTimeout(() => {
            const selection = window.getSelection()
            if (selection && selection.toString().trim()) {
              const selectedText = selection.toString().trim()
              onTextSelected(selectedText, currentPage)
              
              // Clear selection after capturing
              setTimeout(() => {
                if (mounted) {
                  selection.removeAllRanges()
                }
              }, 100)
            }
          }, 50)
        }

        // Add event listener to the whole page div
        pageDiv.addEventListener('mouseup', handleMouseUp)
        pageDiv.addEventListener('touchend', handleMouseUp)
        
        // Cleanup
        return () => {
          mounted = false
          if (selectionTimeout) {
            clearTimeout(selectionTimeout)
          }
          pageDiv.removeEventListener('mouseup', handleMouseUp)
          pageDiv.removeEventListener('touchend', handleMouseUp)
          if (renderTask) {
            renderTask.cancel()
          }
        }
      } catch (err) {
        if (err instanceof Error && err.name !== 'RenderingCancelledException') {
          console.error('Render error:', err)
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }).catch(err => {
      console.error('Page error:', err)
      if (mounted) {
        setLoading(false)
      }
    })

    return () => {
      mounted = false
      if (renderTask) {
        renderTask.cancel()
      }
    }
  }, [pdf, currentPage, scale, onTextSelected])

  if (!pdf) return <div className="p-4">Loading PDF...</div>

  return (
    <div className="h-full flex flex-col">
      {/* Controls */}
      <div className="flex items-center justify-between p-3 border-b bg-gray-50">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            className="px-3 py-1 text-sm border rounded disabled:opacity-50 hover:bg-gray-100"
          >
            Previous
          </button>
          <span className="text-sm">
            Page {currentPage} of {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            className="px-3 py-1 text-sm border rounded disabled:opacity-50 hover:bg-gray-100"
          >
            Next
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScale(Math.max(0.5, scale - 0.25))}
            className="px-2 py-1 text-sm border rounded hover:bg-gray-100"
          >
            -
          </button>
          <span className="text-sm">{Math.round(scale * 100)}%</span>
          <button
            onClick={() => setScale(Math.min(3, scale + 0.25))}
            className="px-2 py-1 text-sm border rounded hover:bg-gray-100"
          >
            +
          </button>
        </div>
      </div>

      {/* PDF Container */}
      <div 
        ref={containerRef} 
        className="flex-1 overflow-auto bg-gray-100 p-4"
      >
        {loading && (
          <div className="text-center text-gray-500 mt-4">Rendering page...</div>
        )}
      </div>

      {/* Instructions */}
      <div className="p-3 bg-blue-50 border-t text-sm text-blue-800">
        <strong>Tip:</strong> Select any text in the PDF to code it with the active code. Make sure to select a code from the sidebar first.
      </div>
    </div>
  )
} 