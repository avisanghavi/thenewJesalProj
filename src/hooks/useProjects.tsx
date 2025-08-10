import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Project } from '../types'
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch projects
  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setProjects(data || [])
    } catch (error) {
      console.error('Error fetching projects:', error)
    } finally {
      setLoading(false)
    }
  }

  // Create project
  const createProject = async (name: string, description?: string) => {
    try {
      const { data: userData } = await supabase.auth.getUser()
      if (!userData.user) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('projects')
        .insert([{ 
          name, 
          description,
          owner_id: userData.user.id
        }])
        .select()
        .single()

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error creating project:', error)
      throw error
    }
  }

  // Update project
  const updateProject = async (id: string, updates: Partial<Project>) => {
    try {
      const { data, error } = await supabase
        .from('projects')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (error) throw error
      setProjects(prev => prev.map(p => p.id === id ? data : p))
      return data
    } catch (error) {
      console.error('Error updating project:', error)
      throw error
    }
  }

  // Delete project
  const deleteProject = async (id: string) => {
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id)

      if (error) throw error
      setProjects(prev => prev.filter(p => p.id !== id))
    } catch (error) {
      console.error('Error deleting project:', error)
      throw error
    }
  }

  // Set up real-time subscription
  useEffect(() => {
    fetchProjects()

    const subscription = supabase
      .channel('projects')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'projects' 
      }, (payload: RealtimePostgresChangesPayload<Project>) => {
        if (payload.eventType === 'INSERT' && payload.new) {
          // Check if project already exists to avoid duplicates
          setProjects(prev => {
            const exists = prev.some(p => p.id === payload.new.id)
            if (exists) return prev
            return [...prev, payload.new as Project]
          })
        } else if (payload.eventType === 'UPDATE' && payload.new) {
          setProjects(prev => prev.map(p => 
            p.id === payload.new.id ? payload.new as Project : p
          ))
        } else if (payload.eventType === 'DELETE' && payload.old) {
          setProjects(prev => prev.filter(p => p.id !== payload.old.id))
        }
      })
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  return {
    projects,
    loading,
    createProject,
    updateProject,
    deleteProject,
    fetchProjects
  }
} 