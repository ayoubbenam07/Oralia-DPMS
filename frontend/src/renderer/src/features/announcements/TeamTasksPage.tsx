import { useState } from 'react'
import { ArrowRight, CheckCircle2, ClipboardList, Plus } from 'lucide-react'
import { Button } from '../../components/Button'
import { ModalDialog } from '../../components/ModalDialog'
import { StatusPill } from '../../components/StatusPill'
import { INITIAL_TEAM_TASKS } from '../../data/announcementsMockData'
import { useAuth } from '../../hooks/useAuth'
import type { TeamTask, TeamTaskStatus } from '../../types/announcements'
import { TeamTabs } from './TeamTabs'

const COLUMNS: Array<{
  status: TeamTaskStatus
  label: string
  tone: 'amber' | 'violet' | 'teal'
  nextStatus?: TeamTaskStatus
  nextLabel?: string
}> = [
  {
    status: 'TODO',
    label: 'À faire',
    tone: 'amber',
    nextStatus: 'IN_PROGRESS',
    nextLabel: 'Commencer'
  },
  {
    status: 'IN_PROGRESS',
    label: 'En cours',
    tone: 'violet',
    nextStatus: 'DONE',
    nextLabel: 'Terminer'
  },
  {
    status: 'DONE',
    label: 'Fait',
    tone: 'teal'
  }
]

export function TeamTasksPage(): React.JSX.Element {
  const { user } = useAuth()
  const [tasks, setTasks] = useState<TeamTask[]>(INITIAL_TEAM_TASKS)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newArea, setNewArea] = useState('Accueil')
  const [newAssignee, setNewAssignee] = useState('')

  const visibleTasks = user ? tasks.filter((task) => task.rolesVisible.includes(user.role)) : tasks

  function moveTask(id: string, nextStatus: TeamTaskStatus): void {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)))
  }

  function handleCreateTask(): void {
    if (!newTitle.trim()) return
    const created: TeamTask = {
      id: `task-${Date.now()}`,
      title: newTitle.trim(),
      area: newArea.trim() || 'Cabinet',
      assigneeName: newAssignee.trim() || user?.fullName || 'Équipe',
      status: 'TODO',
      rolesVisible: ['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST', 'ASSISTANT']
    }
    setTasks((prev) => [created, ...prev])
    setNewTitle('')
    setNewArea('Accueil')
    setNewAssignee('')
    setIsCreateOpen(false)
  }

  return (
    <div className="mx-auto flex max-w-[1128px] flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-bold leading-[40px] tracking-[-0.02em] text-ink">
            Tâches et équipe
          </h1>
          <p className="mt-1 text-[15px] font-medium leading-[22px] text-muted">
            Tâches du cabinet, filtrées selon votre rôle.
          </p>
        </div>

        <Button type="button" onClick={() => setIsCreateOpen(true)}>
          <Plus className="size-4" />
          Nouvelle tâche
        </Button>
      </div>

      <TeamTabs />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const columnTasks = visibleTasks.filter((t) => t.status === col.status)
          return (
            <section
              key={col.status}
              className="flex flex-col gap-3 rounded-[24px] bg-card p-5 shadow-soft"
            >
              <div className="flex items-center justify-between gap-2 pb-1">
                <div className="flex items-center gap-2">
                  <ClipboardList className="size-4 text-deep" />
                  <h2 className="text-[17px] font-bold text-ink">{col.label}</h2>
                </div>
                <StatusPill tone={col.tone}>{columnTasks.length}</StatusPill>
              </div>

              <div className="flex flex-col gap-3">
                {columnTasks.length === 0 ? (
                  <div className="rounded-[14px] border border-dashed border-border px-4 py-6 text-center text-[13px] text-muted">
                    Aucune tâche.
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="flex flex-col gap-2 rounded-[16px] border border-border bg-app p-4"
                    >
                      <div className="text-[15px] font-semibold text-ink">{task.title}</div>
                      <div className="text-[13px] text-muted">
                        {task.area} · {task.assigneeName}
                      </div>
                      <div className="mt-1 flex items-center justify-end">
                        {col.nextStatus ? (
                          <button
                            type="button"
                            onClick={() => moveTask(task.id, col.nextStatus!)}
                            className="inline-flex cursor-pointer items-center gap-1 text-[13px] font-bold text-deep hover:underline"
                          >
                            {col.nextLabel}
                            <ArrowRight className="size-3.5" />
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-deep">
                            <CheckCircle2 className="size-3.5" />
                            Terminée
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )
        })}
      </div>

      <ModalDialog open={isCreateOpen} onClose={() => setIsCreateOpen(false)}>
        <div className="p-6">
          <h3 className="text-[20px] font-bold leading-[28px] text-ink">Nouvelle tâche</h3>
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink">Titre</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ex. Contrôler les consommables"
                className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">Zone</label>
                <input
                  type="text"
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder="Ex. Salle de soins"
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink">
                  Assignée à
                </label>
                <input
                  type="text"
                  value={newAssignee}
                  onChange={(e) => setNewAssignee(e.target.value)}
                  placeholder="Nom du membre"
                  className="h-[42px] w-full rounded-[12px] border border-border bg-app px-3 text-[14px] text-ink outline-none focus:border-deep"
                />
              </div>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
              Annuler
            </Button>
            <Button type="button" onClick={handleCreateTask}>
              Ajouter la tâche
            </Button>
          </div>
        </div>
      </ModalDialog>
    </div>
  )
}
