import { Printer, X } from 'lucide-react'
import { Button } from '../../components/Button'
import type { PatientRecord, PrescriptionRecord } from '../../types/patients'

export type PrintTemplateKind =
  | 'FICHE_PATIENT'
  | 'ORDONNANCE'
  | 'DEVIS'
  | 'CERTIFICAT_MEDICAL'
  | 'ATTESTATION_PRESENCE'
  | 'CONSENTEMENT'
  | 'LETTRE_ADRESSAGE'
  | 'BON_LABO'
  | 'ETIQUETTE_DOSSIER'

const TEMPLATE_META: Record<PrintTemplateKind, { title: string; format: string }> = {
  FICHE_PATIENT: { title: 'Fiche patient', format: 'A4' },
  ORDONNANCE: { title: 'Ordonnance médicale', format: 'A5' },
  DEVIS: { title: 'Devis de traitement', format: 'A4' },
  CERTIFICAT_MEDICAL: { title: 'Certificat médical', format: 'A4' },
  ATTESTATION_PRESENCE: { title: 'Attestation de présence', format: 'A4' },
  CONSENTEMENT: { title: 'Consentement éclairé', format: 'A4' },
  LETTRE_ADRESSAGE: { title: 'Lettre d’adressage', format: 'A4' },
  BON_LABO: { title: 'Bon de commande laboratoire', format: 'A4' },
  ETIQUETTE_DOSSIER: { title: 'Étiquette dossier', format: 'Étiquette 378×210' }
}

interface PatientPrintModalProps {
  open: boolean
  template: PrintTemplateKind
  patient: PatientRecord
  prescription?: PrescriptionRecord | null
  onClose: () => void
  onPrinted?: () => void
}

export function PatientPrintModal({
  open,
  template,
  patient,
  prescription,
  onClose,
  onPrinted
}: PatientPrintModalProps): React.JSX.Element | null {
  if (!open) return null

  const meta = TEMPLATE_META[template]
  const today = new Date().toLocaleDateString('fr-FR')

  const handlePrint = (): void => {
    window.print()
    onPrinted?.()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 print:static print:bg-white print:p-0">
      <div className="flex max-h-[92vh] w-full max-w-[820px] flex-col overflow-hidden rounded-[24px] bg-card shadow-card print:max-h-none print:rounded-none print:shadow-none">
        {/* Toolbar (hidden on print) */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4 print:hidden">
          <div>
            <div className="text-[12px] font-semibold uppercase text-deep">
              N3 · Impression · {meta.format}
            </div>
            <h2 className="text-[18px] font-bold text-ink">{meta.title}</h2>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handlePrint}>
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <Printer className="size-4 shrink-0" />
                Imprimer ({meta.format})
              </span>
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-[10px] p-2 text-muted hover:bg-app hover:text-ink"
              aria-label="Fermer"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="overflow-y-auto bg-app p-6 print:overflow-visible print:bg-white print:p-0">
          <div
            className={`mx-auto rounded-[12px] border border-border bg-white p-8 text-ink shadow-xs print:border-none print:shadow-none ${
              template === 'ETIQUETTE_DOSSIER'
                ? 'max-w-[378px] p-4'
                : template === 'ORDONNANCE'
                  ? 'max-w-[559px]'
                  : 'max-w-[794px]'
            }`}
          >
            {template === 'ETIQUETTE_DOSSIER' ? (
              <div className="flex flex-col gap-1.5 border border-dashed border-ink/30 p-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-deep">
                  Cabinet Dentaire Dr. Amine Benali · Bouira
                </div>
                <div className="text-[18px] font-bold text-ink">{patient.fullName}</div>
                <div className="font-mono text-[13px] font-semibold text-ink">
                  {patient.dossierId}
                </div>
                <div className="text-[12px] text-muted">
                  Né(e) le {patient.birthDate} · Tél : {patient.telephone}
                </div>
              </div>
            ) : (
              <>
                {/* Clinic Letterhead */}
                <div className="flex items-start justify-between border-b border-border pb-4">
                  <div>
                    <div className="text-[18px] font-bold text-deep">
                      Cabinet Dentaire Dr. Amine Benali
                    </div>
                    <div className="text-[12px] text-muted">
                      Chirurgien-Dentiste · Bouira, Algérie
                    </div>
                    <div className="text-[12px] text-muted">Tél : 026 73 XX XX · Oralia DPMS</div>
                  </div>
                  <div className="text-right text-[12px] text-muted">
                    <div>Bouira, le {today}</div>
                    <div className="mt-1 font-mono font-semibold text-ink">
                      Dossier {patient.dossierId}
                    </div>
                  </div>
                </div>

                {/* Patient Box */}
                <div className="mt-4 rounded-[10px] bg-app px-4 py-3 text-[13px]">
                  <span className="font-bold text-ink">Patient : {patient.fullName}</span> ·{' '}
                  {patient.age} ans · Tél : {patient.telephone}
                  {patient.allergies.length > 0 && (
                    <div className="mt-1 font-semibold text-red-text">
                      Allergie(s) signalée(s) :{' '}
                      {patient.allergies.map((a) => a.substance).join(', ')}
                    </div>
                  )}
                </div>

                <h3 className="mt-6 text-center text-[18px] font-bold uppercase tracking-wide text-ink">
                  {meta.title}
                </h3>

                {/* Template Body */}
                <div className="mt-5 min-h-[240px] text-[14px] leading-relaxed text-ink">
                  {template === 'ORDONNANCE' && prescription && (
                    <div className="flex flex-col gap-4">
                      {prescription.items.map((item, idx) => (
                        <div key={item.id} className="border-b border-border pb-2.5">
                          <div className="font-bold">
                            {idx + 1}. {item.medication}
                          </div>
                          <div className="text-[13px] text-muted">
                            {item.dosage} — {item.frequency} pendant {item.duration}
                          </div>
                          {item.instructions && (
                            <div className="text-[12px] italic text-muted">{item.instructions}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {template === 'FICHE_PATIENT' && (
                    <div className="grid grid-cols-2 gap-3 text-[13px]">
                      <div>
                        <strong>Adresse :</strong> {patient.address || '—'}, {patient.commune}
                      </div>
                      <div>
                        <strong>Profession :</strong> {patient.profession || '—'}
                      </div>
                      <div>
                        <strong>Consentement Oralia :</strong>{' '}
                        {patient.oraliaConsent ? 'Signé' : 'Non signé'}
                      </div>
                      <div>
                        <strong>Dernière visite :</strong> {patient.lastVisitAt}
                      </div>
                      <div className="col-span-2 mt-2">
                        <strong>Anamnèse :</strong>{' '}
                        {[
                          patient.anamnesis.hasHeartProblem && 'Cardiopathie',
                          patient.anamnesis.hasDiabetes && 'Diabète',
                          patient.anamnesis.hasHighBloodPressure && 'Hypertension',
                          patient.anamnesis.hasBleedingDisorder && 'Troubles coagulation'
                        ]
                          .filter(Boolean)
                          .join(', ') || 'Aucun facteur majeur déclaré'}
                      </div>
                    </div>
                  )}

                  {template === 'DEVIS' && (
                    <div className="flex flex-col gap-3 text-[13px]">
                      <p>
                        Proposition de plan de soins établie pour {patient.fullName} :
                      </p>
                      <div className="rounded-[10px] border border-border p-4">
                        <div className="flex justify-between font-semibold">
                          <span>Total convenu</span>
                          <span>{patient.totalAgreedDA.toLocaleString('fr-FR')} DA</span>
                        </div>
                        <div className="mt-1 flex justify-between text-muted">
                          <span>Déjà versé</span>
                          <span>{patient.totalPaidDA.toLocaleString('fr-FR')} DA</span>
                        </div>
                        <div className="mt-2 flex justify-between border-t border-border pt-2 font-bold text-deep">
                          <span>Reste à régler</span>
                          <span>{patient.remainingBalanceDA.toLocaleString('fr-FR')} DA</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {template === 'CERTIFICAT_MEDICAL' && (
                    <p>
                      Je soussigné, Dr. Amine Benali, Chirurgien-Dentiste à Bouira, certifie avoir
                      examiné ce jour <strong>{patient.fullName}</strong> et constaté que son état
                      bucco-dentaire nécessite un repos / suivi adapté. Certificat établi à la
                      demande de l’intéressé(e) pour faire valoir ce que de droit.
                    </p>
                  )}

                  {template === 'ATTESTATION_PRESENCE' && (
                    <p>
                      Le Cabinet Dentaire Dr. Amine Benali atteste que{' '}
                      <strong>{patient.fullName}</strong> s’est présenté(e) en consultation le{' '}
                      <strong>{today}</strong> pour des soins dentaires.
                    </p>
                  )}

                  {template === 'CONSENTEMENT' && (
                    <p>
                      Je soussigné(e) <strong>{patient.fullName}</strong> déclare avoir été
                      informé(e) de la nature des soins dentaires proposés, des alternatives
                      thérapeutiques, des risques éventuels et du devis associé, et donne mon
                      consentement éclairé pour la réalisation des actes.
                    </p>
                  )}

                  {template === 'LETTRE_ADRESSAGE' && (
                    <p>
                      Cher confrère, je vous adresse <strong>{patient.fullName}</strong> ({patient.age}{' '}
                      ans) pour avis spécialisé / bilan complémentaire. Antécédents notables :{' '}
                      {patient.anamnesis.otherConditions || 'Aucun antécédent particulier'}.
                    </p>
                  )}

                  {template === 'BON_LABO' && (
                    <div className="flex flex-col gap-2 text-[13px]">
                      <div>
                        <strong>Travail demandé :</strong> Prothèse dentaire sur mesure
                      </div>
                      <div>
                        <strong>Teinte souhaitée :</strong> A2 · Matériau : Zircone / Céramo-métal
                      </div>
                      <div>
                        <strong>Patient :</strong> {patient.fullName} ({patient.dossierId})
                      </div>
                    </div>
                  )}
                </div>

                {/* Signature & Cachet */}
                <div className="mt-8 flex justify-between border-t border-border pt-4 text-[12px] text-muted">
                  <div>Signature patient (si requis)</div>
                  <div className="text-right">
                    <div className="font-semibold text-ink">Dr. Amine Benali</div>
                    <div>Cachet et signature du praticien</div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
