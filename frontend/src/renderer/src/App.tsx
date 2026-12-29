import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { HashRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { NotFound } from './components/ContentStates'
import { DevRoleRouteToolbar } from './components/DevRoleRouteToolbar'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppearanceAdminPage } from './features/admin/AppearanceAdminPage'
import { HelpCenterPage } from './features/admin/HelpCenterPage'
import { PermissionsAdminPage } from './features/admin/PermissionsAdminPage'
import { SecurityAdminPage } from './features/admin/SecurityAdminPage'
import { UsersAdminPage } from './features/admin/UsersAdminPage'
import { AgendaDayPage } from './features/appointments/AgendaDayPage'
import { AgendaMonthPage } from './features/appointments/AgendaMonthPage'
import { AgendaWeekPage } from './features/appointments/AgendaWeekPage'
import { AppointmentCancelPage } from './features/appointments/AppointmentCancelPage'
import { AppointmentClosuresPage } from './features/appointments/AppointmentClosuresPage'
import { AppointmentConflictPage } from './features/appointments/AppointmentConflictPage'
import { AppointmentDetailPage } from './features/appointments/AppointmentDetailPage'
import { AppointmentPlansPage } from './features/appointments/AppointmentPlansPage'
import { AppointmentWaitlistPage } from './features/appointments/AppointmentWaitlistPage'
import { ChairsidePage } from './features/chairside/ChairsidePage'
import { FastVisitPage } from './features/chairside/FastVisitPage'
import { FirstLoginPasswordPage } from './features/access/FirstLoginPasswordPage'
import { ForgotPasswordPage } from './features/access/ForgotPasswordPage'
import { MaintenanceUpdatePage } from './features/access/MaintenanceUpdatePage'
import { RecoveryPage } from './features/access/RecoveryPage'
import { SessionExpiredPage } from './features/access/SessionExpiredPage'
import { WelcomeTourPage } from './features/access/WelcomeTourPage'
import { PaymentsPage } from './features/finance/PaymentsPage'
import { CashflowPage } from './features/finance/CashflowPage'
import { PlansPage } from './features/plans/PlansPage'
import { ReportsPage } from './features/reports/ReportsPage'
import { AppointmentDrawer } from './features/operations/AppointmentDrawer'
import { GlobalSearchModal } from './features/operations/GlobalSearchModal'
import { LockScreenPage } from './features/operations/LockScreenPage'
import { ModuleWorkspacePage } from './features/operations/ModuleWorkspacePage'
import { NewPatientDrawer } from './features/operations/NewPatientDrawer'
import { NotificationDrawer } from './features/operations/NotificationDrawer'
import { ShortcutsModal } from './features/operations/ShortcutsModal'
import { StockAlertsPage } from './features/operations/StockAlertsPage'
import { SystemIncidentModal } from './features/operations/SystemIncidentModal'
import { TomorrowRemindersPage } from './features/operations/TomorrowRemindersPage'
import { OverviewPage } from './features/overview/OverviewPage'
import { DuplicateMergePage } from './features/patients/DuplicateMergePage'
import { PaperImportPage } from './features/patients/PaperImportPage'
import { PatientArchivesPage } from './features/patients/PatientArchivesPage'
import { PatientDossierPage } from './features/patients/PatientDossierPage'
import { PatientsListPage } from './features/patients/PatientsListPage'
import { PrescriptionsPage } from './features/prescriptions/PrescriptionsPage'
import { ArrivalDrawer } from './features/queue/ArrivalDrawer'
import { EmergencyConfirmedPage } from './features/queue/EmergencyConfirmedPage'
import { EmergencyDrawer } from './features/queue/EmergencyDrawer'
import { PatientCheckPage } from './features/queue/PatientCheckPage'
import { QueueAnalysisPage } from './features/queue/QueueAnalysisPage'
import { QueuePage } from './features/queue/QueuePage'
import { RecallDrawer } from './features/queue/RecallDrawer'
import { SuspendedModal } from './features/queue/SuspendedModal'
import { WaitingDisplayPage } from './features/queue/WaitingDisplayPage'
import { ActivityLogPage } from './features/adminSystem/ActivityLogPage'
import { CatalogTemplatesPage } from './features/adminSystem/CatalogTemplatesPage'
import { ClinicSettingsPage } from './features/adminSystem/ClinicSettingsPage'
import { DocumentTemplatesPage } from './features/adminSystem/DocumentTemplatesPage'
import { ImportExportPage } from './features/adminSystem/ImportExportPage'
import { OraliaConsentsPage } from './features/adminSystem/OraliaConsentsPage'
import { SystemBackupPage } from './features/adminSystem/SystemBackupPage'
import { SystemSyncPage } from './features/adminSystem/SystemSyncPage'
import { AnnouncementsPage } from './features/announcements/AnnouncementsPage'
import { HealthTipsFaqPage } from './features/announcements/HealthTipsFaqPage'
import { InternalMessagingPage } from './features/announcements/InternalMessagingPage'
import { StaffSchedulePage } from './features/announcements/StaffSchedulePage'
import { TeamTasksPage } from './features/announcements/TeamTasksPage'
import { BirthdaysLoyaltyPage } from './features/reminders/BirthdaysLoyaltyPage'
import { CampaignsPage } from './features/reminders/CampaignsPage'
import { CommunicationLogPage } from './features/reminders/CommunicationLogPage'
import { FollowUpsPage } from './features/reminders/FollowUpsPage'
import { MessageTemplatesPage } from './features/reminders/MessageTemplatesPage'
import { SatisfactionPage } from './features/reminders/SatisfactionPage'
import { AuthProvider } from './hooks/useAuth'
import { ClinicStoreProvider, useClinicStore } from './hooks/useClinicStore'
import { applyAppearancePreferences, getAppearancePreferences } from './lib/appearanceSettings'
import { DashboardPage } from './pages/DashboardPage'
import { DevUiShowcasePage } from './pages/DevUiShowcasePage'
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
  const { systemIncident, closeSystemIncident, setStatusBarIssue, showToast } = useClinicStore()

  return (
    <AppShell>
      <Outlet />
      <GlobalSearchModal />
      <NotificationDrawer />
      <ShortcutsModal />
      <SystemIncidentModal
        incident={systemIncident}
        onClose={closeSystemIncident}
        onRetrySave={() => {
          setStatusBarIssue('none')
          showToast({ title: 'Enregistrement synchronisé', variant: 'success' })
        }}
      />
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
  useEffect(() => {
    applyAppearancePreferences(getAppearancePreferences())
  }, [])

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ClinicStoreProvider>
          <HashRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/first-login" element={<FirstLoginPasswordPage />} />
              <Route path="/session-expired" element={<SessionExpiredPage />} />
              <Route path="/lock" element={<LockScreenPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/recovery" element={<RecoveryPage />} />
                <Route path="/welcome" element={<WelcomeTourPage />} />
                <Route path="/maintenance" element={<MaintenanceUpdatePage />} />
                <Route path="/queue/c6" element={<WaitingDisplayPage />} />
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

                  {/* C1-C7 Queue & Panels Workflows */}
                  <Route path="/queue" element={<QueuePage />} />
                  <Route path="/queue/c1b" element={<QueuePage presetMode="c1b" />} />
                  <Route path="/queue/c5" element={<QueuePage presetMode="offline" />} />
                  <Route path="/queue/offline" element={<QueuePage presetMode="offline" />} />
                  {import.meta.env.DEV && (
                    <>
                      <Route path="/queue/empty" element={<QueuePage presetMode="empty" />} />
                      <Route path="/queue/loading" element={<QueuePage presetMode="loading" />} />
                      <Route path="/queue/error" element={<QueuePage presetMode="error" />} />
                    </>
                  )}
                  <Route path="/queue/c3b" element={<EmergencyConfirmedPage />} />
                  <Route path="/queue/c4a" element={<PatientCheckPage />} />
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

                  {/* D1-D9 Calendar & Appointment Scheduling */}
                  <Route path="/agenda" element={<AgendaDayPage />} />
                  <Route path="/agenda/week" element={<AgendaWeekPage />} />
                  <Route path="/agenda/month" element={<AgendaMonthPage />} />
                  <Route path="/agenda/d4b" element={<AppointmentConflictPage />} />
                  <Route path="/agenda/appointment/:id" element={<AppointmentDetailPage />} />
                  <Route
                    path="/agenda/appointment/:id/cancel"
                    element={<AppointmentCancelPage />}
                  />
                  <Route path="/agenda/waitlist" element={<AppointmentWaitlistPage />} />
                  <Route path="/agenda/plans" element={<AppointmentPlansPage />} />
                  <Route path="/agenda/plans/:planId" element={<AppointmentPlansPage />} />
                  <Route path="/agenda/closures" element={<AppointmentClosuresPage />} />
                  <Route path="/patients" element={<PatientsListPage />} />
                  <Route path="/patients/duplicates" element={<DuplicateMergePage />} />
                  <Route path="/patients/import" element={<PaperImportPage />} />
                  <Route path="/patients/archives" element={<PatientArchivesPage />} />
                  <Route path="/patients/:id" element={<PatientDossierPage />} />
                  <Route path="/plans" element={<PlansPage />} />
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
                  <Route path="/prescriptions" element={<PrescriptionsPage />} />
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
                  {/* K1-K5 Announcements, Leave & Team (Role-Guarded per Figma) */}
                  <Route path="/tasks" element={<TeamTasksPage />} />
                  <Route path="/tasks/messages" element={<InternalMessagingPage />} />
                  <Route element={<ProtectedRoute allowedRoles={['DENTIST']} />}>
                    <Route path="/tasks/schedule" element={<StaffSchedulePage />} />
                  </Route>
                  <Route
                    element={
                      <ProtectedRoute
                        allowedRoles={['DENTIST', 'INFORMATICIENNE', 'RECEPTIONIST']}
                      />
                    }
                  >
                    <Route path="/announcements" element={<AnnouncementsPage />} />
                  </Route>
                  <Route element={<ProtectedRoute allowedRoles={['DENTIST']} />}>
                    <Route path="/announcements/health-tips" element={<HealthTipsFaqPage />} />
                  </Route>
                  <Route path="/payments" element={<PaymentsPage />} />
                  <Route path="/cashflow" element={<CashflowPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  {/* M1-M3 System, Backup & Activity Log (Dentiste only) */}
                  <Route element={<ProtectedRoute allowedRoles={['DENTIST']} />}>
                    <Route path="/system" element={<SystemBackupPage />} />
                    <Route path="/system/sync" element={<SystemSyncPage />} />
                    <Route path="/activity" element={<ActivityLogPage />} />
                  </Route>
                  <Route path="/help" element={<HelpCenterPage />} />
                  <Route
                    element={
                      <ProtectedRoute
                        requiredZone="settings"
                        deniedTitle="Administration réservée au Dentiste"
                      />
                    }
                  >
                    <Route path="/settings" element={<Navigate to="/settings/users" replace />} />
                    <Route path="/settings/users" element={<UsersAdminPage />} />
                    <Route path="/settings/permissions" element={<PermissionsAdminPage />} />
                    <Route path="/settings/appearance" element={<AppearanceAdminPage />} />
                    <Route path="/settings/security" element={<SecurityAdminPage />} />
                    {/* M6-M10 Clinic Configuration, Catalog, Docs, Consents & Import/Export */}
                    <Route path="/settings/clinic" element={<ClinicSettingsPage />} />
                    <Route path="/settings/catalog" element={<CatalogTemplatesPage />} />
                    <Route path="/settings/documents" element={<DocumentTemplatesPage />} />
                    <Route path="/settings/consents" element={<OraliaConsentsPage />} />
                    <Route path="/settings/import-export" element={<ImportExportPage />} />
                  </Route>
                  {import.meta.env.DEV && <Route path="/dev/ui" element={<DevUiShowcasePage />} />}
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>

            <DevRoleRouteToolbar />
          </HashRouter>
        </ClinicStoreProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}

export default App
