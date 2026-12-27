import * as adminService from './admin.service.js';

function handleError(res, err) {
  const status = err.statusCode || 500;
  return res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}

export async function listUsers(req, res) {
  try { return res.status(200).json(await adminService.listUsers()); }
  catch (err) { return handleError(res, err); }
}

export async function createUser(req, res) {
  try { return res.status(201).json(await adminService.createUser(req.body, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function updateUserStatus(req, res) {
  try { return res.status(200).json(await adminService.updateUserStatus(req.params.id, req.body.status, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function resetUserPassword(req, res) {
  try { return res.status(200).json(await adminService.resetUserPassword(req.params.id, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function unlockUser(req, res) {
  try { return res.status(200).json(await adminService.unlockUser(req.params.id, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getPermissions(req, res) {
  try { return res.status(200).json(await adminService.getPermissions()); }
  catch (err) { return handleError(res, err); }
}

export async function updatePermissions(req, res) {
  try { return res.status(200).json(await adminService.updatePermissions(req.body, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getSecurityPolicy(req, res) {
  try { return res.status(200).json(await adminService.getSecurityPolicy()); }
  catch (err) { return handleError(res, err); }
}

export async function updateSecurityPolicy(req, res) {
  try { return res.status(200).json(await adminService.updateSecurityPolicy(req.body, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getLoginAttempts(req, res) {
  try { return res.status(200).json(await adminService.getLoginAttempts()); }
  catch (err) { return handleError(res, err); }
}

export async function getAuditLogs(req, res) {
  try { return res.status(200).json(await adminService.getAuditLogs()); }
  catch (err) { return handleError(res, err); }
}

export async function getBackups(req, res) {
  try { return res.status(200).json(await adminService.getBackups()); }
  catch (err) { return handleError(res, err); }
}

export async function createBackupLog(req, res) {
  try { return res.status(201).json(await adminService.createBackupLog(req.body, req.user, req.ip)); }
  catch (err) { return handleError(res, err); }
}

export async function getNotifications(req, res) {
  try { return res.status(200).json(await adminService.getNotificationsForUser(req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function markNotificationRead(req, res) {
  try { return res.status(200).json(await adminService.markNotificationRead(req.params.id, req.user)); }
  catch (err) { return handleError(res, err); }
}

export async function getSystemStatus(req, res) {
  try { return res.status(200).json(await adminService.getSystemStatus()); }
  catch (err) { return handleError(res, err); }
}
