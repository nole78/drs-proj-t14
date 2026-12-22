import type { LoginRequestDTO, LoginResponseDTO, RegisterRequestDTO } from "../dtos/auth";
import { api } from "./httpClient";

export const register = (body: RegisterRequestDTO) => api.post<LoginResponseDTO>("/api/auth/register", body);
export const login = (body: LoginRequestDTO) => api.post<LoginResponseDTO>("/api/auth/login", body);
export const logout = () => api.post<null>("/api/auth/logout");
// New token with the role currently in the database; the old one is revoked
export const refreshToken = () => api.post<LoginResponseDTO>("/api/auth/token");
export const getMe = () => api.get<LoginResponseDTO>("/api/auth/me");