export async function lockCashSession(tx, day) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`cash-session:${day}`}))`;
}
