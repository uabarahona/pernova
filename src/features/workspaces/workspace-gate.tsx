import { useState } from 'react'
import { Plus, Users, ArrowRight, Loader2, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/use-auth'
import { useWorkspace } from './use-workspace'
import { useCreateWorkspace, usePendingInvitations, useAcceptInvitation } from './workspace-queries'

export default function WorkspaceGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const { workspaces, loading, refreshWorkspaces, switchWorkspace } = useWorkspace()
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const createWorkspace = useCreateWorkspace()
  const { data: invitations = [], isLoading: invLoading } = usePendingInvitations()
  const acceptInvitation = useAcceptInvitation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex items-center space-x-2">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm text-gray-500">Cargando espacios...</span>
        </div>
      </div>
    )
  }

  // If user has workspaces and one is selected, show app
  if (workspaces.length > 0) {
    return <>{children}</>
  }

  // Only block on invitations when showing the no-workspace screen
  if (invLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex items-center space-x-2">
          <Loader2 size={20} className="animate-spin" />
          <span className="text-sm text-gray-500">Cargando espacios...</span>
        </div>
      </div>
    )
  }

  // No workspaces — show creation/invitation screen
  const handleCreate = async () => {
    if (!name.trim()) return
    const ws = await createWorkspace.mutateAsync({ name: name.trim() })
    await refreshWorkspaces()
    switchWorkspace(ws.id)
  }

  const handleAccept = async (invitationId: string) => {
    await acceptInvitation.mutateAsync(invitationId)
    await refreshWorkspaces()
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md p-8">
        <div className="flex items-center justify-center space-x-2 mb-8">
          <div className="w-8 h-8 bg-black rounded flex items-center justify-center">
            <span className="text-white font-bold text-sm">SP</span>
          </div>
          <span className="text-xl font-bold">Manager</span>
        </div>

        <h2 className="text-lg font-bold text-center mb-1">Bienvenido</h2>
        <p className="text-sm text-gray-500 text-center mb-2">
          Crea un espacio de trabajo o acepta una invitación para comenzar.
        </p>
        <div className="flex items-center justify-center mb-8">
          <span className="text-xs text-gray-400 mr-2">{user?.email}</span>
          <button
            onClick={() => supabase.auth.signOut()}
            className="text-xs text-gray-400 hover:text-red-500 flex items-center gap-1 transition-colors"
          >
            <LogOut size={12} />
            Cerrar sesión
          </button>
        </div>

        {/* Pending Invitations */}
        {invitations.length > 0 && (
          <div className="mb-6">
            <h3 className="text-xs font-bold uppercase text-gray-400 mb-3 flex items-center">
              <Users size={12} className="mr-1" /> Invitaciones Pendientes
            </h3>
            <div className="space-y-2">
              {invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium">{inv.workspace_name}</p>
                    <p className="text-xs text-gray-400">Te invitaron a unirte</p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleAccept(inv.id)}
                    disabled={acceptInvitation.isPending}
                  >
                    <ArrowRight size={14} />
                    Unirme
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Create Workspace */}
        {!showCreate ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Plus size={20} className="text-gray-400" />
            </div>
            <h3 className="text-sm font-bold mb-1">Crear Espacio de Trabajo</h3>
            <p className="text-xs text-gray-500 mb-4">
              Un espacio de trabajo contiene tu inventario, ventas y finanzas.
            </p>
            <Button onClick={() => setShowCreate(true)} className="w-full">
              <Plus size={16} />
              Crear Espacio
            </Button>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h3 className="text-sm font-bold mb-3">Nombre del Espacio</h3>
            <div className="space-y-3">
              <div>
                <Label>Nombre</Label>
                <Input
                  placeholder="Ej. Mi Negocio"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setShowCreate(false)
                    setName('')
                  }}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={handleCreate}
                  disabled={createWorkspace.isPending || !name.trim()}
                >
                  {createWorkspace.isPending ? 'Creando...' : 'Crear'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
