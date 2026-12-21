import type { Gender, UserDTO } from './user'

export type RegisterRequestDTO = {
    name: string
    surname: string
    email: string
    password: string
    date_of_birth: string
    gender: Gender
    state: string
    street: string
    street_number: string
}

export type LoginRequestDTO = {
    email: string
    password: string
}

// Returned by both login and register (the new user is logged in right away)
export type LoginResponseDTO = {
    access_token: string
    user: UserDTO
}