export async function lockCashSession(tx, day) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`cash-session:${day}`}))`;
}
