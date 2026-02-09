import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { WorkspaceRow, WorkspaceMemberRow, WorkspaceInvitationRow } from '@/lib/supabase'

// --- Workspace CRUD ---

export function useWorkspaces() {
  return useQuery({
    queryKey: ['workspaces'],
    queryFn: async (): Promise<WorkspaceRow[]> => {
      const { data, error } = await supabase
        .from('workspaces')
        .select('*')
        .order('created_at', { ascending: true })

      if (error) throw error
      return data as WorkspaceRow[]
    },
  })
}

export function useCreateWorkspace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { name: string }) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Create workspace
      const { data: workspace, error: wsError } = await supabase
        .from('workspaces')
        .insert({ name: input.name, created_by: user.id })
        .select()
        .single()

      if (wsError) throw wsError

      // Add creator as owner
      const { error: memberError } = await supabase
        .from('workspace_members')
        .insert({
          workspace_id: workspace.id,
          user_id: user.id,
          role: 'owner',
        })

      if (memberError) throw memberError

      return workspace as WorkspaceRow
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { id: string; name: string }) => {
      const { data, error } = await supabase
        .from('workspaces')
        .update({ name: input.name })
        .eq('id', input.id)
        .select()
        .single()

      if (error) throw error
      return data as WorkspaceRow
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
    },
  })
}

// --- Members ---

export function useWorkspaceMembers(workspaceId: string | null) {
  return useQuery({
    queryKey: ['workspace_members', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<WorkspaceMemberRow[]> => {
      const { data, error } = await supabase
        .from('workspace_members')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .order('joined_at', { ascending: true })

      if (error) throw error
      return data as WorkspaceMemberRow[]
    },
  })
}

export function useRemoveMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from('workspace_members')
        .delete()
        .eq('id', memberId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace_members'] })
    },
  })
}

// --- Invitations ---

export function useWorkspaceInvitations(workspaceId: string | null) {
  return useQuery({
    queryKey: ['workspace_invitations', workspaceId],
    enabled: !!workspaceId,
    queryFn: async (): Promise<WorkspaceInvitationRow[]> => {
      const { data, error } = await supabase
        .from('workspace_invitations')
        .select('*')
        .eq('workspace_id', workspaceId!)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })

      if (error) throw error
      return data as WorkspaceInvitationRow[]
    },
  })
}

export function useInviteMember() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { workspace_id: string; email: string }) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data, error } = await supabase
        .from('workspace_invitations')
        .insert({
          workspace_id: input.workspace_id,
          email: input.email,
          invited_by: user.id,
        })
        .select()
        .single()

      if (error) throw error
      return data as WorkspaceInvitationRow
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workspace_invitations'] })
    },
  })
}

export function usePendingInvitations() {
  return useQuery({
    queryKey: ['my_invitations'],
    queryFn: async (): Promise<(WorkspaceInvitationRow & { workspace_name: string })[]> => {
      const { data, error } = await supabase
        .from('workspace_invitations')
        .select('*, workspaces(name)')
        .eq('status', 'pending')

      if (error) throw error

      return (data as any[]).map((inv) => ({
        ...inv,
        workspace_name: inv.workspaces?.name ?? 'Desconocido',
      }))
    },
  })
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (invitationId: string) => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Get the invitation
      const { data: invitation, error: fetchError } = await supabase
        .from('workspace_invitations')
        .select('*')
        .eq('id', invitationId)
        .single()

      if (fetchError) throw fetchError

      // Add user as member
      const { error: memberError } = await supabase
        .from('workspace_members')
        .insert({
          workspace_id: invitation.workspace_id,
          user_id: user.id,
          role: 'member',
        })

      if (memberError) throw memberError

      // Mark invitation as accepted
      const { error: updateError } = await supabase
        .from('workspace_invitations')
        .update({ status: 'accepted' })
        .eq('id', invitationId)

      if (updateError) throw updateError
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my_invitations'] })
      queryClient.invalidateQueries({ queryKey: ['workspaces'] })
      queryClient.invalidateQueries({ queryKey: ['workspace_members'] })
    },
  })
}
