-- Grant DB role permissions on E1-E22 patient dossier tables added on main
GRANT SELECT, INSERT, UPDATE, DELETE ON
  "PatientAllergy",
  "PatientToothRecord",
  "PatientPerioSite",
  "PatientImaging",
  "PatientDocument",
  "PatientCommunication",
  "PatientNoteTask",
  "PatientFamilyLink"
TO app_dentist, app_informaticienne;

GRANT SELECT, INSERT, UPDATE ON
  "PatientDocument",
  "PatientCommunication",
  "PatientNoteTask",
  "PatientFamilyLink"
TO app_receptionist;

GRANT SELECT ON
  "PatientAllergy",
  "PatientToothRecord",
  "PatientPerioSite",
  "PatientImaging",
  "PatientDocument",
  "PatientCommunication",
  "PatientNoteTask",
  "PatientFamilyLink"
TO app_assistant;

GRANT INSERT, UPDATE ON
  "PatientImaging",
  "PatientNoteTask"
TO app_assistant;
