// AI Summary Generation Service
// This uses OpenAI's API to generate summaries.

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || ''

// Debug logging (remove in production)
console.log('OpenAI API Key configured:', OPENAI_API_KEY ? `Yes (${OPENAI_API_KEY.slice(0, 10)}...)` : 'No')

export async function generateAISummary(codes: { name: string; color: string }[], annotationsByCode: Map<string, string[]>): Promise<string> {
  // If no API key is configured, use a simple fallback
  if (!OPENAI_API_KEY || OPENAI_API_KEY === 'your-api-key-here' || OPENAI_API_KEY.length < 10) {
    console.log('No valid OpenAI API key found, using fallback summary')
    return generateSimpleSummary(codes, annotationsByCode)
  }

  try {
    // Prepare the data for the prompt
    let codeDetails = ''
    codes.forEach(code => {
      const quotes = annotationsByCode.get(code.name) || []
      if (quotes.length > 0) {
        codeDetails += `\n\n**${code.name}** (${quotes.length} annotations):\n`
        quotes.forEach((quote, idx) => {
          codeDetails += `${idx + 1}. "${quote}"\n`
        })
      }
    })

    const prompt = `
You are analyzing a medical transcript that has been coded for qualitative research. 
The transcript has been annotated with the following codes and their corresponding text segments:

${codeDetails}

Please provide a comprehensive analysis report that includes:

1. **Executive Summary**: A brief overview of the main findings and themes across all codes.

2. **Key Themes and Patterns**: Identify overarching themes that emerge across multiple codes. Look for relationships and connections between different coded segments.

3. **Code-Specific Insights**: For each code, provide:
   - Main findings within that code
   - How it relates to other codes
   - Any notable patterns or observations

4. **Clinical/Research Implications**: Based on the coded data, what are the key takeaways for clinical practice or research?

5. **Recommendations**: Suggest areas for further investigation or action items based on the analysis.

Keep the report professional, well-structured, and suitable for medical research or clinical documentation. Focus on synthesizing insights across all codes rather than treating them in isolation.
`

    console.log('Calling OpenAI API...')
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a medical research assistant specialized in qualitative analysis. You excel at identifying patterns, themes, and insights from coded transcript data to produce comprehensive research reports.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500 // Increased for comprehensive report
      })
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => null)
      console.error('OpenAI API error:', response.status, errorData)
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }

    const data = await response.json()
    console.log('OpenAI API call successful')
    return data.choices[0].message.content.trim()
  } catch (error) {
    console.error('AI summary generation failed:', error)
    // Fallback to simple summary
    return generateSimpleSummary(codes, annotationsByCode)
  }
}

// Simple fallback summary generator (no AI)
function generateSimpleSummary(codes: { name: string; color: string }[], annotationsByCode: Map<string, string[]>): string {
  let totalAnnotations = 0
  let report = '# Analysis Report\n\n'
  
  // Count total annotations
  annotationsByCode.forEach(quotes => {
    totalAnnotations += quotes.length
  })
  
  report += `## Overview\n\nThis document contains ${totalAnnotations} coded segments across ${codes.length} different codes.\n\n`
  
  // Analyze word frequency across all codes
  const globalWordFreq = new Map<string, number>()
  const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been', 'be', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'them', 'their', 'what', 'which', 'who', 'when', 'where', 'why', 'how', 'all', 'each', 'every', 'some', 'any', 'few', 'more', 'most', 'other', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'between', 'under', 'again', 'further', 'then', 'once'])
  
  annotationsByCode.forEach(quotes => {
    quotes.forEach(quote => {
      const words = quote.toLowerCase().split(/\W+/).filter(w => w.length > 3 && !stopWords.has(w))
      words.forEach(word => {
        globalWordFreq.set(word, (globalWordFreq.get(word) || 0) + 1)
      })
    })
  })
  
  // Get top 10 most frequent words across all codes
  const topGlobalWords = Array.from(globalWordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => `${word} (${count})`)
  
  if (topGlobalWords.length > 0) {
    report += `## Key Terms Across All Codes\n\nMost frequently mentioned terms: ${topGlobalWords.join(', ')}\n\n`
  }
  
  // Code-specific analysis
  report += '## Code Analysis\n\n'
  codes.forEach(code => {
    const quotes = annotationsByCode.get(code.name) || []
    if (quotes.length === 0) {
      report += `### ${code.name}\nNo annotations for this code.\n\n`
      return
    }
    
    report += `### ${code.name} (${quotes.length} annotations)\n\n`
    
    // Calculate statistics for this code
    const totalLength = quotes.reduce((sum, q) => sum + q.length, 0)
    const avgLength = Math.round(totalLength / quotes.length)
    
    report += `Average annotation length: ${avgLength} characters\n\n`
    
    // Show sample quotes (up to 3)
    const samples = quotes.slice(0, 3)
    if (samples.length > 0) {
      report += 'Representative excerpts:\n'
      samples.forEach((quote, i) => {
        const truncated = quote.length > 150 ? quote.substring(0, 147) + '...' : quote
        report += `- "${truncated}"\n`
      })
      report += '\n'
    }
  })
  
  report += '\n---\n*Note: This is a basic analysis. For more detailed insights, configure an OpenAI API key in your environment variables (VITE_OPENAI_API_KEY).*'
  
  return report
} 