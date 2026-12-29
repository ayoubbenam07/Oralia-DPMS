import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckSquare,
  FileImage,
  FileText,
  MessageSquare,
  Plus,
  Printer,
  Square,
  Users
} from 'lucide-react'
import { Button } from '../../components/Button'
import { StatusPill } from '../../components/StatusPill'
import type {
  ClinicalHistoryEntry,
  FamilyLink,
  ImagingItem,
  PatientCommunication,
  PatientDocument,
  PatientNoteTask,
  PatientRecord
} from '../../types/patients'
import type { PrintTemplateKind } from './PatientPrintModal'

/* ---------------- E8: Historique clinique ---------------- */
export function ClinicalHistoryTab({
  history,
  readOnly,
  onAddEntry
}: {
  history: ClinicalHistoryEntry[]
  readOnly: boolean
  onAddEntry: (entry: Omit<ClinicalHistoryEntry, 'id'>) => Promise<void>
}): React.JSX.Element {
  const [act, setAct] = useState('')
  const [toothFdi, setToothFdi] = useState('')
  const [notes, setNotes] = useState('')

  const handleAdd = async (): Promise<void> => {
    if (!act.trim() || readOnly) return
    await onAddEntry({
      date: new Date().toISOString().slice(0, 10),
      act: act.trim(),
      category: 'SOINS_CONSERVATEURS',
      toothFdi: toothFdi ? Number(toothFdi) : undefined,
      practitioner: 'Dr. Amine Benali',
      notes: notes.trim()
    })
    setAct('')
    setToothFdi('')
    setNotes('')
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <h2 className="text-[16px] font-bold text-ink">Historique clinique</h2>

      {!readOnly && (
        <div className="grid grid-cols-1 gap-2 rounded-[12px] bg-app p-3 md:grid-cols-12">
          <input
            type="text"
            placeholder="Acte réalisé (ex. Composite OD)"
            value={act}
            onChange={(e) => setAct(e.target.value)}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-5"
          />
          <input
            type="number"
            placeholder="Dent FDI"
            value={toothFdi}
            onChange={(e) => setToothFdi(e.target.value)}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-2"
          />
          <input
            type="text"
            placeholder="Notes de séance…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-3"
          />
          <Button size="sm" className="md:col-span-2" onClick={handleAdd} disabled={!act.trim()}>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="size-3.5 shrink-0" />
              Ajouter
            </span>
          </Button>
        </div>
      )}

      {history.length === 0 ? (
        <p className="text-[14px] text-muted">Aucun acte enregistré dans l’historique.</p>
      ) : (
        <div className="divide-y divide-border">
          {history.map((item) => (
            <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink">{item.act}</span>
                  {item.toothFdi && <StatusPill tone="teal">Dent {item.toothFdi}</StatusPill>}
                </div>
                <div className="mt-1 text-[13px] text-muted">
                  {item.date} · {item.practitioner}
                </div>
                {item.notes && <div className="mt-1 text-[13px] text-ink">{item.notes}</div>}
              </div>
              {typeof item.amountDA === 'number' && item.amountDA > 0 && (
                <div className="font-semibold text-ink">
                  {item.amountDA.toLocaleString('fr-FR')} DA
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- E10: Imagerie ---------------- */
export function ImagingTab({
  imaging,
  readOnly,
  staffName,
  onAddImaging
}: {
  imaging: ImagingItem[]
  readOnly: boolean
  staffName: string
  onAddImaging: (item: Omit<ImagingItem, 'id'>) => Promise<void>
}): React.JSX.Element {
  const [title, setTitle] = useState('')
  const [modality, setModality] = useState<ImagingItem['modality']>('RETRO_ALVEOLAIRE')
  const [toothFdi, setToothFdi] = useState('')

  const handleAdd = async (): Promise<void> => {
    if (!title.trim() || readOnly) return
    await onAddImaging({
      title: title.trim(),
      modality,
      date: new Date().toISOString().slice(0, 10),
      toothFdi: toothFdi ? Number(toothFdi) : undefined,
      notes: 'Cliché ajouté au dossier.',
      uploadedBy: staffName
    })
    setTitle('')
    setToothFdi('')
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <h2 className="text-[16px] font-bold text-ink">Imagerie dentaire</h2>

      {!readOnly && (
        <div className="grid grid-cols-1 gap-2 rounded-[12px] bg-app p-3 md:grid-cols-12">
          <input
            type="text"
            placeholder="Titre du cliché (ex. Rétro-alvéolaire 36)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-5"
          />
          <select
            value={modality}
            onChange={(e) => setModality(e.target.value as ImagingItem['modality'])}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-3"
          >
            <option value="RETRO_ALVEOLAIRE">Rétro-alvéolaire</option>
            <option value="PANORAMIQUE">Panoramique</option>
            <option value="CBCT">CBCT</option>
            <option value="PHOTO_CLINIQUE">Photo clinique</option>
          </select>
          <input
            type="number"
            placeholder="Dent FDI"
            value={toothFdi}
            onChange={(e) => setToothFdi(e.target.value)}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px] md:col-span-2"
          />
          <Button size="sm" className="md:col-span-2" onClick={handleAdd} disabled={!title.trim()}>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="size-3.5 shrink-0" />
              Ajouter
            </span>
          </Button>
        </div>
      )}

      {imaging.length === 0 ? (
        <p className="text-[14px] text-muted">Aucun cliché enregistré.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {imaging.map((img) => (
            <div
              key={img.id}
              className="flex flex-col gap-2 rounded-[16px] border border-border bg-app p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-ink">
                  <FileImage className="size-4 text-deep" />
                  {img.title}
                </div>
                <StatusPill tone="neutral">{img.modality}</StatusPill>
              </div>
              <div className="text-[12px] text-muted">
                {img.date} {img.toothFdi ? `· Dent ${img.toothFdi}` : ''} · {img.uploadedBy}
              </div>
              <div className="text-[13px] text-ink">{img.notes}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- E11: Documents & consentements ---------------- */
export function DocumentsTab({
  documents,
  readOnly,
  staffName,
  onAddDocument,
  onPrintTemplate
}: {
  documents: PatientDocument[]
  readOnly: boolean
  staffName: string
  onAddDocument: (doc: Omit<PatientDocument, 'id'>) => Promise<void>
  onPrintTemplate: (template: PrintTemplateKind) => void
}): React.JSX.Element {
  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[16px] font-bold text-ink">Documents et consentements</h2>
          <p className="text-[13px] text-muted">
            Générez et imprimez les modèles officiels du cabinet.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { tpl: 'FICHE_PATIENT', label: 'Fiche patient (A4)' },
              { tpl: 'CONSENTEMENT', label: 'Consentement (A4)' },
              { tpl: 'CERTIFICAT_MEDICAL', label: 'Certificat médical' },
              { tpl: 'ATTESTATION_PRESENCE', label: 'Attestation présence' },
              { tpl: 'LETTRE_ADRESSAGE', label: 'Lettre adressage' },
              { tpl: 'BON_LABO', label: 'Bon labo' },
              { tpl: 'ETIQUETTE_DOSSIER', label: 'Étiquette' }
            ] as const
          ).map((item) => (
            <Button
              key={item.tpl}
              size="sm"
              variant="secondary"
              onClick={() => onPrintTemplate(item.tpl)}
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <Printer className="size-3.5 shrink-0" />
                {item.label}
              </span>
            </Button>
          ))}
        </div>
      </div>

      {!readOnly && (
        <div>
          <Button
            size="sm"
            onClick={() =>
              void onAddDocument({
                title: 'Consentement éclairé signé',
                type: 'CONSENTEMENT',
                createdAt: new Date().toISOString().slice(0, 10),
                signed: true,
                createdBy: staffName
              })
            }
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Plus className="size-4 shrink-0" />
              Archiver un consentement signé
            </span>
          </Button>
        </div>
      )}

      {documents.length === 0 ? (
        <p className="text-[14px] text-muted">Aucun document archivé.</p>
      ) : (
        <div className="divide-y divide-border">
          {documents.map((doc) => (
            <div key={doc.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <FileText className="size-4 text-deep" />
                <div>
                  <div className="font-semibold text-ink">{doc.title}</div>
                  <div className="text-[12px] text-muted">
                    {doc.createdAt} · {doc.createdBy}
                  </div>
                </div>
              </div>
              <StatusPill tone={doc.signed ? 'teal' : 'amber'}>
                {doc.signed ? 'Signé' : 'En attente'}
              </StatusPill>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- E14: Communications ---------------- */
export function CommunicationsTab({
  communications,
  staffName,
  onSend
}: {
  communications: PatientCommunication[]
  staffName: string
  onSend: (comm: Omit<PatientCommunication, 'id'>) => Promise<void>
}): React.JSX.Element {
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [channel, setChannel] = useState<PatientCommunication['channel']>('APP_ORALIA')

  const handleSend = async (): Promise<void> => {
    if (!subject.trim() || !message.trim()) return
    await onSend({
      channel,
      direction: 'OUTBOUND',
      subject: subject.trim(),
      message: message.trim(),
      sentAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      status: 'DELIVERED',
      author: staffName
    })
    setSubject('')
    setMessage('')
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <h2 className="text-[16px] font-bold text-ink">Communications</h2>

      <div className="flex flex-col gap-3 rounded-[16px] bg-app p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as PatientCommunication['channel'])}
            className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px]"
          >
            <option value="APP_ORALIA">Notification App Oralia</option>
            <option value="SMS">SMS</option>
            <option value="APPEL">Compte-rendu d’appel</option>
          </select>
          <input
            type="text"
            placeholder="Objet (ex. Rappel de rendez-vous)"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="h-[40px] rounded-[10px] border border-border bg-card px-3 text-[14px] sm:col-span-2"
          />
        </div>
        <textarea
          rows={2}
          placeholder="Message au patient…"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="rounded-[10px] border border-border bg-card p-3 text-[14px]"
        />
        <div className="flex justify-end">
          <Button size="sm" onClick={handleSend} disabled={!subject.trim() || !message.trim()}>
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <MessageSquare className="size-4 shrink-0" />
              Enregistrer / Envoyer
            </span>
          </Button>
        </div>
      </div>

      {communications.length === 0 ? (
        <p className="text-[14px] text-muted">Aucun échange enregistré.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {communications.map((c) => (
            <div key={c.id} className="rounded-[14px] border border-border bg-app p-3.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-ink">{c.subject}</span>
                <StatusPill tone="teal">{c.channel}</StatusPill>
              </div>
              <p className="mt-1 text-[13px] text-ink">{c.message}</p>
              <div className="mt-1 text-[11px] text-muted">
                {c.sentAt} · {c.author}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- E15: Notes et tâches ---------------- */
export function NotesTasksTab({
  notesTasks,
  staffName,
  onUpsert
}: {
  notesTasks: PatientNoteTask[]
  staffName: string
  onUpsert: (item: Omit<PatientNoteTask, 'id'> & { id?: string }) => Promise<void>
}): React.JSX.Element {
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<'NOTE' | 'TASK'>('TASK')

  const handleAdd = async (): Promise<void> => {
    if (!title.trim()) return
    await onUpsert({
      kind,
      title: title.trim(),
      body: '',
      done: false,
      createdAt: new Date().toISOString().slice(0, 10),
      author: staffName
    })
    setTitle('')
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <h2 className="text-[16px] font-bold text-ink">Notes et tâches internes</h2>

      <div className="flex flex-wrap gap-2 rounded-[12px] bg-app p-2.5">
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as 'NOTE' | 'TASK')}
          className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px]"
        >
          <option value="TASK">Tâche</option>
          <option value="NOTE">Note</option>
        </select>
        <input
          type="text"
          placeholder="Ex. Préparer empreinte prothèse…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-[36px] min-w-[220px] flex-1 rounded-[9px] border border-border bg-card px-3 text-[13px]"
        />
        <Button size="sm" onClick={handleAdd} disabled={!title.trim()}>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <Plus className="size-3.5 shrink-0" />
            Ajouter
          </span>
        </Button>
      </div>

      {notesTasks.length === 0 ? (
        <p className="text-[14px] text-muted">Aucune note ou tâche.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {notesTasks.map((nt) => (
            <button
              key={nt.id}
              type="button"
              onClick={() => void onUpsert({ ...nt, done: !nt.done })}
              className="flex items-center justify-between rounded-[14px] border border-border bg-app px-4 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                {nt.done ? (
                  <CheckSquare className="size-4 text-deep" />
                ) : (
                  <Square className="size-4 text-muted" />
                )}
                <div>
                  <div className={`font-semibold ${nt.done ? 'text-muted line-through' : 'text-ink'}`}>
                    {nt.title}
                  </div>
                  <div className="text-[12px] text-muted">
                    {nt.createdAt} · {nt.author}
                  </div>
                </div>
              </div>
              <StatusPill tone={nt.kind === 'TASK' ? 'amber' : 'neutral'}>
                {nt.kind === 'TASK' ? 'Tâche' : 'Note'}
              </StatusPill>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- E16: Famille et proches ---------------- */
export function FamilyTab({
  patient,
  allPatients,
  readOnly,
  onAddLink
}: {
  patient: PatientRecord
  allPatients: PatientRecord[]
  readOnly: boolean
  onAddLink: (link: Omit<FamilyLink, 'id'>) => Promise<void>
}): React.JSX.Element {
  const navigate = useNavigate()
  const candidates = allPatients.filter(
    (p) =>
      p.id !== patient.id &&
      !patient.familyLinks.some((fl) => fl.relatedPatientId === p.id)
  )
  const [selectedId, setSelectedId] = useState(candidates[0]?.id ?? '')
  const [relation, setRelation] = useState<FamilyLink['relation']>('CONJOINT')

  const handleAdd = async (): Promise<void> => {
    const target = candidates.find((c) => c.id === selectedId)
    if (!target || readOnly) return
    await onAddLink({
      relatedPatientId: target.id,
      relatedFullName: target.fullName,
      relatedDossierId: target.dossierId,
      relation,
      phone: target.telephone
    })
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-[16px] border border-border bg-card p-4 shadow-soft">
      <h2 className="text-[16px] font-bold text-ink">Famille et proches</h2>

      {!readOnly && candidates.length > 0 && (
        <div className="flex flex-wrap gap-2 rounded-[12px] bg-app p-2.5">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="h-[36px] min-w-[200px] flex-1 rounded-[9px] border border-border bg-card px-3 text-[13px]"
          >
            {candidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} ({c.dossierId})
              </option>
            ))}
          </select>
          <select
            value={relation}
            onChange={(e) => setRelation(e.target.value as FamilyLink['relation'])}
            className="h-[36px] rounded-[9px] border border-border bg-card px-3 text-[13px]"
          >
            <option value="CONJOINT">Conjoint(e)</option>
            <option value="ENFANT">Enfant</option>
            <option value="PARENT">Parent</option>
            <option value="FRATRIE">Fratrie</option>
            <option value="AUTRE">Autre</option>
          </select>
          <Button size="sm" onClick={handleAdd}>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Plus className="size-3.5 shrink-0" />
              Lier
            </span>
          </Button>
        </div>
      )}

      {patient.familyLinks.length === 0 ? (
        <p className="text-[14px] text-muted">Aucun proche lié à ce dossier.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {patient.familyLinks.map((fl) => (
            <div
              key={fl.id}
              onClick={() => navigate(`/patients/${fl.relatedPatientId}`)}
              className="flex cursor-pointer items-center justify-between rounded-[14px] border border-border bg-app p-4 hover:border-deep"
            >
              <div className="flex items-center gap-3">
                <Users className="size-4 text-deep" />
                <div>
                  <div className="font-bold text-ink">{fl.relatedFullName}</div>
                  <div className="text-[12px] text-muted">
                    {fl.relatedDossierId} · {fl.phone}
                  </div>
                </div>
              </div>
              <StatusPill tone="teal">{fl.relation}</StatusPill>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
