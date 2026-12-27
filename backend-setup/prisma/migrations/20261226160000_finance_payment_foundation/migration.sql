CREATE TYPE "CancellationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "Payment"
  ADD COLUMN "idempotencyKey" TEXT,
  ADD COLUMN "reversalOfId" TEXT;

CREATE UNIQUE INDEX "Payment_idempotencyKey_key" ON "Payment"("idempotencyKey");
CREATE UNIQUE INDEX "Payment_reversalOfId_key" ON "Payment"("reversalOfId");
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_reversalOfId_fkey"
  FOREIGN KEY ("reversalOfId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Receipt" (
  "id" TEXT NOT NULL,
  "number" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Receipt_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Receipt_number_key" ON "Receipt"("number");
CREATE UNIQUE INDEX "Receipt_paymentId_key" ON "Receipt"("paymentId");
ALTER TABLE "Receipt" ADD CONSTRAINT "Receipt_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "PaymentCancellationRequest" (
  "id" TEXT NOT NULL,
  "paymentId" TEXT NOT NULL,
  "requestedById" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "CancellationStatus" NOT NULL DEFAULT 'PENDING',
  "reviewedById" TEXT,
  "reviewReason" TEXT,
  "reversalId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "PaymentCancellationRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PaymentCancellationRequest_reversalId_key" ON "PaymentCancellationRequest"("reversalId");
CREATE INDEX "PaymentCancellationRequest_status_createdAt_idx" ON "PaymentCancellationRequest"("status", "createdAt");
ALTER TABLE "PaymentCancellationRequest" ADD CONSTRAINT "PaymentCancellationRequest_paymentId_fkey"
  FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentCancellationRequest" ADD CONSTRAINT "PaymentCancellationRequest_requestedById_fkey"
  FOREIGN KEY ("requestedById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PaymentCancellationRequest" ADD CONSTRAINT "PaymentCancellationRequest_reviewedById_fkey"
  FOREIGN KEY ("reviewedById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PaymentCancellationRequest" ADD CONSTRAINT "PaymentCancellationRequest_reversalId_fkey"
  FOREIGN KEY ("reversalId") REFERENCES "Payment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TYPE "CashSessionStatus" AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE "ExpenseCategory" AS ENUM ('LABORATOIRE', 'SALAIRES', 'FOURNITURES', 'AUTRES_POSTES');

CREATE TABLE "CashSession" (
  "id" TEXT NOT NULL,
  "sessionDate" DATE NOT NULL,
  "openingFloatDA" INTEGER NOT NULL DEFAULT 0,
  "countedAmountDA" INTEGER,
  "expectedAmountDA" INTEGER,
  "varianceDA" INTEGER,
  "status" "CashSessionStatus" NOT NULL DEFAULT 'OPEN',
  "declaredById" TEXT,
  "declaredAt" TIMESTAMP(3),
  "closedById" TEXT,
  "closedAt" TIMESTAMP(3),
  CONSTRAINT "CashSession_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CashSession_sessionDate_key" ON "CashSession"("sessionDate");
ALTER TABLE "CashSession" ADD CONSTRAINT "CashSession_declaredById_fkey"
  FOREIGN KEY ("declaredById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CashSession" ADD CONSTRAINT "CashSession_closedById_fkey"
  FOREIGN KEY ("closedById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Expense" (
  "id" TEXT NOT NULL,
  "amountDA" INTEGER NOT NULL,
  "category" "ExpenseCategory" NOT NULL,
  "description" TEXT NOT NULL,
  "occurrenceDate" DATE NOT NULL,
  "payee" TEXT,
  "cashSessionId" TEXT,
  "recordedById" TEXT NOT NULL,
  "isVoided" BOOLEAN NOT NULL DEFAULT false,
  "voidedAt" TIMESTAMP(3),
  "voidedById" TEXT,
  "replacesExpenseId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Expense_replacesExpenseId_key" ON "Expense"("replacesExpenseId");
CREATE INDEX "Expense_occurrenceDate_category_idx" ON "Expense"("occurrenceDate", "category");
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_cashSessionId_fkey"
  FOREIGN KEY ("cashSessionId") REFERENCES "CashSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_recordedById_fkey"
  FOREIGN KEY ("recordedById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_voidedById_fkey"
  FOREIGN KEY ("voidedById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_replacesExpenseId_fkey"
  FOREIGN KEY ("replacesExpenseId") REFERENCES "Expense"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "ClinicAct" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "tariffDA" INTEGER NOT NULL,
  "durationMins" INTEGER NOT NULL,
  "sessionCount" INTEGER NOT NULL,
  "effectiveFrom" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "effectiveUntil" DATE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ClinicAct_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ClinicAct_name_effectiveFrom_idx" ON "ClinicAct"("name", "effectiveFrom");

CREATE TYPE "EstimateStatus" AS ENUM ('DRAFT', 'PRESENTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');
CREATE TABLE "TreatmentEstimate" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "status" "EstimateStatus" NOT NULL DEFAULT 'DRAFT',
  "createdById" TEXT NOT NULL,
  "presentedAt" TIMESTAMP(3),
  "acceptedAt" TIMESTAMP(3),
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "TreatmentEstimate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TreatmentEstimate_status_presentedAt_idx" ON "TreatmentEstimate"("status", "presentedAt");
ALTER TABLE "TreatmentEstimate" ADD CONSTRAINT "TreatmentEstimate_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TreatmentEstimate" ADD CONSTRAINT "TreatmentEstimate_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "TreatmentEstimateVersion" (
  "id" TEXT NOT NULL,
  "estimateId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "workCategory" "WorkCategory" NOT NULL,
  "description" TEXT NOT NULL,
  "totalPriceDA" INTEGER NOT NULL,
  "presentedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TreatmentEstimateVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TreatmentEstimateVersion_estimateId_version_key" ON "TreatmentEstimateVersion"("estimateId", "version");
ALTER TABLE "TreatmentEstimateVersion" ADD CONSTRAINT "TreatmentEstimateVersion_estimateId_fkey"
  FOREIGN KEY ("estimateId") REFERENCES "TreatmentEstimate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "CareSheet" (
  "id" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "actName" TEXT NOT NULL,
  "actCategory" TEXT NOT NULL,
  "sessionDate" DATE NOT NULL,
  "organism" TEXT NOT NULL,
  "preparedById" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CareSheet_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CareSheet_patientId_createdAt_idx" ON "CareSheet"("patientId", "createdAt");
ALTER TABLE "CareSheet" ADD CONSTRAINT "CareSheet_patientId_fkey"
  FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CareSheet" ADD CONSTRAINT "CareSheet_preparedById_fkey"
  FOREIGN KEY ("preparedById") REFERENCES "StaffUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
