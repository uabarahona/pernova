import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { WorkspaceRow, WorkspaceMemberRow } from '@/lib/supabase'

interface WorkspaceContextValue {
  currentWorkspace: WorkspaceRow | null
  workspaces: WorkspaceRow[]
  membership: WorkspaceMemberRow | null
  loading: boolean
  switchWorkspace: (workspaceId: string) => void
  refreshWorkspaces: () => Promise<void>
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

const STORAGE_KEY = 'pernova_workspace_id'

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspaces, setWorkspaces] = useState<WorkspaceRow[]>([])
  const [memberships, setMemberships] = useState<WorkspaceMemberRow[]>([])
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(
    () => localStorage.getItem(STORAGE_KEY)
  )
  const [loading, setLoading] = useState(true)
  const hasFetchedOnce = useRef(false)

  const fetchWorkspaces = useCallback(async () => {
    // Only show full-screen loading on initial load, not on refetches
    if (!hasFetchedOnce.current) {
      setLoading(true)
    }
    try {
      // Fetch memberships for this user
      const { data: memberData, error: memberError } = await supabase
        .from('workspace_members')
        .select('*')

      if (memberError) throw memberError

      const members = memberData as WorkspaceMemberRow[]
      setMemberships(members)

      if (members.length === 0) {
        setWorkspaces([])
        setCurrentWorkspaceId(null)
        localStorage.removeItem(STORAGE_KEY)
        setLoading(false)
        return
      }

      // Fetch the actual workspaces
      const workspaceIds = members.map((m) => m.workspace_id)
      const { data: wsData, error: wsError } = await supabase
        .from('workspaces')
        .select('*')
        .in('id', workspaceIds)
        .order('created_at', { ascending: true })

      if (wsError) throw wsError

      const ws = wsData as WorkspaceRow[]
      setWorkspaces(ws)

      // Auto-select workspace
      const savedId = localStorage.getItem(STORAGE_KEY)
      const savedExists = ws.some((w) => w.id === savedId)

      if (savedExists) {
        setCurrentWorkspaceId(savedId)
      } else if (ws.length > 0) {
        setCurrentWorkspaceId(ws[0].id)
        localStorage.setItem(STORAGE_KEY, ws[0].id)
      } else {
        setCurrentWorkspaceId(null)
        localStorage.removeItem(STORAGE_KEY)
      }
    } catch (err) {
      console.error('Error fetching workspaces:', err)
    } finally {
      setLoading(false)
      hasFetchedOnce.current = true
    }
  }, [])

  useEffect(() => {
    fetchWorkspaces()
  }, [fetchWorkspaces])

  const switchWorkspace = useCallback((workspaceId: string) => {
    setCurrentWorkspaceId(workspaceId)
    localStorage.setItem(STORAGE_KEY, workspaceId)
  }, [])

  const currentWorkspace = workspaces.find((w) => w.id === currentWorkspaceId) ?? null
  const membership = memberships.find(
    (m) => m.workspace_id === currentWorkspaceId
  ) ?? null

  return (
    <WorkspaceContext.Provider
      value={{
        currentWorkspace,
        workspaces,
        membership,
        loading,
        switchWorkspace,
        refreshWorkspaces: fetchWorkspaces,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext)
  if (!ctx) throw new Error('useWorkspace must be used within a WorkspaceProvider')
  return ctx
}
