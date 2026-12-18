// Must match UserRole and Gender in backend/src/models/user.py (enum values)
export const UserRole = {
  FISHERMAN: 'fisherman',
  AUTHOR: 'author',
  ADMIN: 'admin',
} as const
export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const Gender = {
  MALE: 'male',
  FEMALE: 'female',
  OTHER: 'other',
} as const
export type Gender = (typeof Gender)[keyof typeof Gender]

// Must match UserDTO in backend/src/dtos/user_dto.py
export type UserDTO = {
  id: number
  name: string
  surname: string
  email: string
  date_of_birth: string
  gender: Gender
  state: string | null
  street: string | null
  street_number: string | null
  role: UserRole
}
