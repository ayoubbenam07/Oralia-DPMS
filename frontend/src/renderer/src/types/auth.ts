export type StaffRole = 'DENTIST' | 'INFORMATICIENNE' | 'RECEPTIONIST' | 'ASSISTANT'

export interface StaffUser {
  id: string
  fullName: string
  username: string
  role: StaffRole
  pcStation: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  user: StaffUser
}
