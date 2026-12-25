import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { DevRoleRouteToolbar } from './components/DevRoleRouteToolbar'
import { ProtectedRoute } from './components/ProtectedRoute'
import { ChairsidePage } from './features/chairside/ChairsidePage'
import { FastVisitPage } from './features/chairside/FastVisitPage'
import { AppointmentDrawer } from './features/operations/AppointmentDrawer'
import { GlobalSearchModal } from './features/operations/GlobalSearchModal'
import { LockScreenPage } from './features/operations/LockScreenPage'
import { ModuleWorkspacePage } from './features/operations/ModuleWorkspacePage'
import { NewPatientDrawer } from './features/operations/NewPatientDrawer'
import { StockAlertsPage } from './features/operations/StockAlertsPage'
import { TomorrowRemindersPage } from './features/operations/TomorrowRemindersPage'
import { OverviewPage } from './features/overview/OverviewPage'
import { ArrivalDrawer } from './features/queue/ArrivalDrawer'
import { EmergencyConfirmedPage } from './features/queue/EmergencyConfirmedPage'
import { EmergencyDrawer } from './features/queue/EmergencyDrawer'
import { PatientCheckPage } from './features/queue/PatientCheckPage'
import { QueueAnalysisPage } from './features/queue/QueueAnalysisPage'
import { QueuePage } from './features/queue/QueuePage'
import { RecallDrawer } from './features/queue/RecallDrawer'
import { SuspendedModal } from './features/queue/SuspendedModal'
import { WaitingDisplayPage } from './features/queue/WaitingDisplayPage'
import { BirthdaysLoyaltyPage } from './features/reminders/BirthdaysLoyaltyPage'
import { CampaignsPage } from './features/reminders/CampaignsPage'
import { CommunicationLogPage } from './features/reminders/CommunicationLogPage'
import { FollowUpsPage } from './features/reminders/FollowUpsPage'
import { MessageTemplatesPage } from './features/reminders/MessageTemplatesPage'
import { SatisfactionPage } from './features/reminders/SatisfactionPage'
import { AuthProvider } from './hooks/useAuth'
import { ClinicStoreProvider } from './hooks/useClinicStore'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false
    }
  }
})

function AuthenticatedLayout(): React.JSX.Element {
  return (
    <AppShell>
      <Outlet />
      <GlobalSearchModal />
      <ArrivalDrawer />
      <EmergencyDrawer />
      <RecallDrawer />
      <NewPatientDrawer />
      <AppointmentDrawer />
      <SuspendedModal />
    </AppShell>
  )
}

function App(): React.JSX.Element {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ClinicStoreProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/lock" element={<LockScreenPage />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<AuthenticatedLayout />}>
                  {/* B1-B4 Overview Routes */}
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/b1" element={<OverviewPage forcedRole="DENTIST" />} />
                  <Route path="/b2" element={<OverviewPage forcedRole="INFORMATICIENNE" />} />
                  <Route path="/b3" element={<OverviewPage forcedRole="RECEPTIONIST" />} />
                  <Route path="/b4" element={<OverviewPage forcedRole="ASSISTANT" />} />

                  {/* B5 Chairside Mode & E9 Fast Visit */}
                  <Route path="/b5" element={<ChairsidePage />} />
                  <Route path="/chairside" element={<ChairsidePage />} />
                  <Route path="/fast-visit" element={<FastVisitPage />} />

                  {/* C1-C7 Queue & Chairside Workflows */}
                  <Route path="/queue" element={<QueuePage />} />
                  <Route path="/queue/c1b" element={<QueuePage presetMode="c1b" />} />
                  <Route path="/queue/offline" element={<QueuePage presetMode="offline" />} />
                  <Route path="/queue/c3b" element={<EmergencyConfirmedPage />} />
                  <Route path="/queue/c4a" element={<PatientCheckPage />} />
                  <Route path="/queue/c6" element={<WaitingDisplayPage />} />
                  <Route path="/queue/c7" element={<QueueAnalysisPage />} />

                  {/* Linked Sub-Pages from B1-B4 Cards */}
                  <Route path="/stock/alerts" element={<StockAlertsPage />} />

                  {/* F1-F7 Reminders & Follow-ups (Role-Guarded per Figma) */}
                  <Route
                    element={
                      <ProtectedRoute
                        allowedRoles={['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']}
                      />
                    }
                  >
                    <Route path="/followups" element={<FollowUpsPage />} />
                    <Route path="/followups/tomorrow" element={<TomorrowRemindersPage />} />
                    <Route path="/followups/log" element={<CommunicationLogPage />} />
                  </Route>
                  <Route
                    element={
                      <ProtectedRoute allowedRoles={['DENTIST', 'INFORMATICIENNE']} />
                    }
                  >
                    <Route path="/followups/templates" element={<MessageTemplatesPage />} />
                    <Route path="/followups/birthdays" element={<BirthdaysLoyaltyPage />} />
                  </Route>
                  <Route element={<ProtectedRoute allowedRoles={['DENTIST']} />}>
                    <Route path="/followups/campaigns" element={<CampaignsPage />} />
                    <Route path="/followups/satisfaction" element={<SatisfactionPage />} />
                  </Route>

                  {/* Secondary Sidebar Modules (Role-Guarded) */}
                  <Route
                    path="/agenda"
                    element={
                      <ModuleWorkspacePage
                        title="Agenda & RDV"
                        subtitle="Planification des consultations et créneaux du cabinet."
                      />
                    }
                  />
                  <Route
                    path="/patients"
                    element={
                      <ModuleWorkspacePage
                        title="Patients"
                        subtitle="128 dossiers actifs · 41 archivés."
                      />
                    }
                  />
                  <Route
                    path="/plans"
                    element={
                      <ModuleWorkspacePage
                        title="Plans & devis"
                        subtitle="Suivi des plans de traitement et devis."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE']}
                      />
                    }
                  />
                  <Route
                    path="/imaging"
                    element={
                      <ModuleWorkspacePage
                        title="Imagerie"
                        subtitle="Clichés panoramiques et rétro-alvéolaires."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']}
                      />
                    }
                  />
                  <Route
                    path="/prescriptions"
                    element={
                      <ModuleWorkspacePage
                        title="Ordonnances"
                        subtitle="Rédaction et contrôle des allergies médicamenteuses."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE']}
                      />
                    }
                  />
                  <Route
                    path="/lab"
                    element={
                      <ModuleWorkspacePage
                        title="Laboratoire"
                        subtitle="Commandes prothétiques, essayages et délais."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE']}
                      />
                    }
                  />
                  <Route
                    path="/sterilization"
                    element={
                      <ModuleWorkspacePage
                        title="Stérilisation"
                        subtitle="Cycles autoclave, traçabilité et maintenance."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE', 'ASSISTANT']}
                      />
                    }
                  />
                  <Route
                    path="/stock"
                    element={
                      <ModuleWorkspacePage
                        title="Stock & fournisseurs"
                        subtitle="Inventaire du cabinet et seuils d’alerte."
                      />
                    }
                  />
                  <Route
                    path="/tasks"
                    element={
                      <ModuleWorkspacePage
                        title="Tâches & équipe"
                        subtitle="Coordination interne et suivi des actions."
                      />
                    }
                  />
                  <Route
                    path="/announcements"
                    element={
                      <ModuleWorkspacePage
                        title="Annonces & congés"
                        subtitle="Communications du cabinet et fermetures exceptionnelles."
                        allowedRoles={['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']}
                      />
                    }
                  />
                  <Route
                    path="/payments"
                    element={
                      <ModuleWorkspacePage
                        title="Paiements"
                        subtitle="Encaissement rapide et reçus de versement."
                        allowedRoles={['DENTIST', 'RECEPTIONIST']}
                      />
                    }
                  />
                  <Route
                    path="/cashflow"
                    element={
                      <ModuleWorkspacePage
                        title="Caisse & dépenses"
                        subtitle="Coffre financier, clôture de caisse et dépenses."
                        allowedRoles={['DENTIST']}
                      />
                    }
                  />
                  <Route
                    path="/reports"
                    element={
                      <ModuleWorkspacePage
                        title="Rapports & analyses"
                        subtitle="Indicateurs financiers, rétention et activité."
                        allowedRoles={['DENTIST']}
                      />
                    }
                  />
                  <Route
                    path="/system"
                    element={
                      <ModuleWorkspacePage
                        title="Sauvegarde & système"
                        subtitle="Sauvegardes locales et synchronisation poste."
                        allowedRoles={['DENTIST']}
                      />
                    }
                  />
                  <Route
                    path="/activity"
                    element={
                      <ModuleWorkspacePage
                        title="Journal d’activité"
                        subtitle="Traçabilité des actions et écritures inverses."
                        allowedRoles={['DENTIST']}
                      />
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ModuleWorkspacePage
                        title="Paramètres"
                        subtitle="Droits, permissions et préférences du cabinet."
                        allowedRoles={['DENTIST']}
                      />
                    }
                  />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>

            <DevRoleRouteToolbar />
          </HashRouter>
        </ClinicStoreProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
