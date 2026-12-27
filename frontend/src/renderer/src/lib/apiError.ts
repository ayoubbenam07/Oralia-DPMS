import axios from 'axios'

export type ApiErrorKind = 'unreachable' | 'server_error' | 'auth' | 'refused'

export interface ApiErrorInfo {
  kind: ApiErrorKind
  status?: number
  serverMessage: string
}

export const SERVER_UNREACHABLE_MESSAGE =
  'Impossible de joindre le serveur. Vérifiez la connexion et réessayez.'

function extractServerMessage(data: unknown): string {
  if (!data || typeof data !== 'object') return ''
  const record = data as Record<string, unknown>
  const raw =
    typeof record.message === 'string'
      ? record.message
      : typeof record.error === 'string'
        ? record.error
        : ''
  if (!raw) return ''
  const normalized = raw.trim().toLowerCase()
  if (normalized === 'invalid username or password') {
    return 'Identifiant ou mot de passe incorrect'
  }
  return raw.trim()
}

/**
 * Classifies an Axios or runtime API error so UI states can distinguish an
 * unreachable backend (network, CSP block, timeout) from server rejections.
 */
export function classifyApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    if (status === undefined) {
      return { kind: 'unreachable', serverMessage: '' }
    }
    const serverMessage = extractServerMessage(error.response?.data)
    if (status >= 500) {
      return { kind: 'server_error', status, serverMessage }
    }
    if (status === 400 || status === 401) {
      return { kind: 'auth', status, serverMessage }
    }
    return { kind: 'refused', status, serverMessage }
  }

  if (error instanceof TypeError) {
    return { kind: 'unreachable', serverMessage: '' }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return { kind: 'server_error', serverMessage: error.message.trim() }
  }

  return { kind: 'unreachable', serverMessage: '' }
}

/**
 * Formats a French error string that distinguishes unreachable servers from
 * server-side refusals (4xx) or internal errors (5xx).
 */
export function formatFrenchApiError(error: unknown, fallbackLabel: string): string {
  const info = classifyApiError(error)
  if (info.kind === 'unreachable') {
    return SERVER_UNREACHABLE_MESSAGE
  }
  if (info.kind === 'server_error') {
    const detail = info.serverMessage ? ` (${info.serverMessage})` : ''
    const code = info.status ? ` HTTP ${info.status}` : ''
    return `${fallbackLabel} Le serveur a renvoyé une erreur${code}${detail}.`
  }
  if (info.status === 401 || info.status === 403) {
    return `${fallbackLabel} Accès refusé par le serveur (HTTP ${info.status}).`
  }
  if (info.serverMessage) {
    return `${fallbackLabel} Le serveur a refusé la requête : ${info.serverMessage}`
  }
  return `${fallbackLabel} Le serveur a refusé la requête${info.status ? ` (HTTP ${info.status})` : ''}.`
}
