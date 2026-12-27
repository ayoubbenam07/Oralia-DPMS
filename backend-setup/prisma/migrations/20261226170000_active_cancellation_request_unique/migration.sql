CREATE UNIQUE INDEX "PaymentCancellationRequest_one_active_per_payment"
ON "PaymentCancellationRequest"("paymentId")
WHERE "status" IN ('PENDING', 'APPROVED');
