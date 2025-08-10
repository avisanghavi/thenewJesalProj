import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { Transcript } from '../types'

export function useTranscripts(projectId: string | null) {
  const [transcripts, setTranscripts] = useState<Transcript[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fetchTranscripts = async () => {
    if (!projectId) return
    try {
      setLoading(true)
      setError(null)
      const { data, error } = await supabase
        .from('transcripts')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
      if (error) throw error
      setTranscripts(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load transcripts')
    } finally {
      setLoading(false)
    }
  }

  const uploadTranscript = async (file: File) => {
    if (!projectId) throw new Error('Missing project id')
    try {
      setError(null)
      const fileExt = file.name.split('.').pop()
      const fileName = `${crypto.randomUUID()}.${fileExt}`
      const storagePath = `${projectId}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('transcripts')
        .upload(storagePath, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError

      const { data, error: insertError } = await supabase
        .from('transcripts')
        .insert({
          project_id: projectId,
          file_name: file.name,
          file_path: storagePath,
          mime_type: file.type || null,
          size_bytes: file.size,
        })
        .select()
        .single()
      if (insertError) throw insertError

      setTranscripts(prev => [data, ...prev])
      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upload failed'
      setError(message)
      throw new Error(message)
    }
  }

  const deleteTranscript = async (transcriptId: string) => {
    const t = transcripts.find(x => x.id === transcriptId)
    try {
      setError(null)
      if (t?.file_path) {
        await supabase.storage.from('transcripts').remove([t.file_path])
      }
      const { error } = await supabase
        .from('transcripts')
        .delete()
        .eq('id', transcriptId)
      if (error) throw error
      setTranscripts(prev => prev.filter(x => x.id !== transcriptId))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Delete failed'
      setError(message)
      throw new Error(message)
    }
  }

  useEffect(() => {
    fetchTranscripts()
    if (!projectId) return

    const channel = supabase
      .channel(`transcripts-${projectId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transcripts', filter: `project_id=eq.${projectId}` }, (payload: RealtimePostgresChangesPayload<Transcript>) => {
        if (payload.eventType === 'INSERT') {
          const newT = payload.new as Transcript
          setTranscripts(prev => (prev.some(t => t.id === newT.id) ? prev : [newT, ...prev]))
        } else if (payload.eventType === 'UPDATE') {
          const up = payload.new as Transcript
          setTranscripts(prev => prev.map(t => (t.id === up.id ? up : t)))
        } else if (payload.eventType === 'DELETE') {
          const old = payload.old as Transcript
          setTranscripts(prev => prev.filter(t => t.id !== old.id))
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId])

  return { transcripts, loading, error, fetchTranscripts, uploadTranscript, deleteTranscript }
} 