import { useState, useEffect } from 'react'
import { UserPlus, X, Mail, Shield, Eye, Edit2, Trash2 } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

interface Collaborator {
  id: string
  user_id: string
  email: string
  role: 'viewer' | 'editor' | 'admin'
  accepted_at: string | null
}

interface ProjectCollaboratorsProps {
  projectId: string
  ownerId: string
}

export function ProjectCollaborators({ projectId, ownerId }: ProjectCollaboratorsProps) {
  const { user } = useAuth()
  const [collaborators, setCollaborators] = useState<Collaborator[]>([])
  const [showInviteForm, setShowInviteForm] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'viewer' | 'editor' | 'admin'>('editor')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isOwner = user?.id === ownerId

  useEffect(() => {
    fetchCollaborators()
  }, [projectId])

  const fetchCollaborators = async () => {
    try {
      // Get collaborators with user profiles
      const { data, error } = await supabase
        .from('project_collaborators')
        .select(`
          id,
          user_id,
          role,
          accepted_at,
          profiles!inner(email)
        `)
        .eq('project_id', projectId)

      if (error) throw error

      const formattedData = data?.map(item => ({
        id: item.id,
        user_id: item.user_id,
        email: (item.profiles as any).email,
        role: item.role,
        accepted_at: item.accepted_at
      })) || []

      setCollaborators(formattedData)
    } catch (err) {
      console.error('Error fetching collaborators:', err)
    }
  }

  const inviteCollaborator = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      // Check if user exists
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', inviteEmail)
        .single()

      if (profileData) {
        // User exists, add as collaborator directly
        const { error } = await supabase
          .from('project_collaborators')
          .insert({
            project_id: projectId,
            user_id: profileData.id,
            role: inviteRole,
            invited_by: user?.id,
            accepted_at: new Date().toISOString()
          })

        if (error) throw error
      } else {
        // User doesn't exist, create invitation
        const { error } = await supabase
          .from('project_invitations')
          .insert({
            project_id: projectId,
            email: inviteEmail,
            role: inviteRole,
            invited_by: user?.id
          })

        if (error) throw error
      }

      setInviteEmail('')
      setShowInviteForm(false)
      fetchCollaborators()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to invite collaborator')
    } finally {
      setLoading(false)
    }
  }

  const updateRole = async (collaboratorId: string, newRole: 'viewer' | 'editor' | 'admin') => {
    try {
      const { error } = await supabase
        .from('project_collaborators')
        .update({ role: newRole })
        .eq('id', collaboratorId)

      if (error) throw error
      fetchCollaborators()
    } catch (err) {
      console.error('Error updating role:', err)
    }
  }

  const removeCollaborator = async (collaboratorId: string) => {
    try {
      const { error } = await supabase
        .from('project_collaborators')
        .delete()
        .eq('id', collaboratorId)

      if (error) throw error
      fetchCollaborators()
    } catch (err) {
      console.error('Error removing collaborator:', err)
    }
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'viewer': return <Eye size={16} />
      case 'editor': return <Edit2 size={16} />
      case 'admin': return <Shield size={16} />
      default: return null
    }
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Team Members</h3>
        {isOwner && (
          <button
            onClick={() => setShowInviteForm(!showInviteForm)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            <UserPlus size={16} />
            Invite
          </button>
        )}
      </div>

      {showInviteForm && (
        <form onSubmit={inviteCollaborator} className="mb-4 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-3">Invite Collaborator</h4>
          
          {error && (
            <div className="mb-3 p-2 bg-red-50 text-red-700 text-sm rounded">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <div className="flex-1">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Email address"
                className="w-full px-3 py-2 border rounded-md text-sm"
                required
              />
            </div>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as any)}
              className="px-3 py-2 border rounded-md text-sm"
            >
              <option value="viewer">Viewer</option>
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 text-sm"
            >
              Send
            </button>
            <button
              type="button"
              onClick={() => setShowInviteForm(false)}
              className="px-3 py-2 text-gray-600 hover:text-gray-800"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mt-2 text-xs text-gray-500">
            <p>• Viewers can view and comment</p>
            <p>• Editors can create and modify content</p>
            <p>• Admins can manage team members</p>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {/* Owner */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
              {user?.email?.[0].toUpperCase()}
            </div>
            <div>
              <p className="font-medium text-sm">{user?.email}</p>
              <p className="text-xs text-gray-500">Owner</p>
            </div>
          </div>
          <Shield className="text-gray-400" size={20} />
        </div>

        {/* Collaborators */}
        {collaborators.map((collaborator) => (
          <div key={collaborator.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-white text-sm font-medium">
                {collaborator.email[0].toUpperCase()}
              </div>
              <div>
                <p className="font-medium text-sm">{collaborator.email}</p>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  {getRoleIcon(collaborator.role)}
                  {collaborator.role}
                </p>
              </div>
            </div>
            
            {isOwner && (
              <div className="flex items-center gap-2">
                <select
                  value={collaborator.role}
                  onChange={(e) => updateRole(collaborator.id, e.target.value as any)}
                  className="text-sm border rounded px-2 py-1"
                >
                  <option value="viewer">Viewer</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  onClick={() => removeCollaborator(collaborator.id)}
                  className="text-red-600 hover:text-red-700 p-1"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
} 