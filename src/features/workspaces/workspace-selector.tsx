import { useState } from 'react'
import { ChevronDown, Plus, Check } from 'lucide-react'
import { useWorkspace } from './use-workspace'
import { useCreateWorkspace } from './workspace-queries'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

export default function WorkspaceSelector() {
  const { currentWorkspace, workspaces, switchWorkspace, refreshWorkspaces } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const createWorkspace = useCreateWorkspace()

  const handleCreate = async () => {
    if (!newName.trim()) return
    const ws = await createWorkspace.mutateAsync({ name: newName.trim() })
    await refreshWorkspaces()
    switchWorkspace(ws.id)
    setNewName('')
    setShowCreate(false)
    setOpen(false)
  }

  const handleSelect = (id: string) => {
    switchWorkspace(id)
    setOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors text-sm"
      >
        <span className="font-medium truncate">
          {currentWorkspace?.name ?? 'Sin espacio'}
        </span>
        <ChevronDown
          size={14}
          className={`text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <>
          {/* Overlay to close on click outside */}
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />

          <div className="absolute left-0 right-0 top-full mt-1 z-40 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
            <div className="max-h-48 overflow-y-auto">
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => handleSelect(ws.id)}
                  className="w-full flex items-center justify-between px-3 py-2 text-sm hover:bg-gray-50 transition-colors"
                >
                  <span className="truncate">{ws.name}</span>
                  {ws.id === currentWorkspace?.id && (
                    <Check size={14} className="text-black flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>

            <div className="border-t border-gray-100">
              {!showCreate ? (
                <button
                  onClick={() => setShowCreate(true)}
                  className="w-full flex items-center space-x-2 px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  <Plus size={14} />
                  <span>Nuevo espacio</span>
                </button>
              ) : (
                <div className="p-2 space-y-2">
                  <Input
                    placeholder="Nombre del espacio"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreate()
                      if (e.key === 'Escape') {
                        setShowCreate(false)
                        setNewName('')
                      }
                    }}
                  />
                  <div className="flex space-x-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="flex-1 text-xs"
                      onClick={() => {
                        setShowCreate(false)
                        setNewName('')
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={handleCreate}
                      disabled={createWorkspace.isPending || !newName.trim()}
                    >
                      {createWorkspace.isPending ? '...' : 'Crear'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
