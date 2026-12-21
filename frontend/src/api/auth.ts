import type { LoginRequestDTO, LoginResponseDTO, RegisterRequestDTO } from "../dtos/auth";
import { api } from "./httpClient";

export const register = (body: RegisterRequestDTO) => api.post<LoginResponseDTO>("/api/auth/register/", body);
export const login = (body: LoginRequestDTO) => api.post<LoginResponseDTO>("/api/auth/login/", body);
export const logout = () => api.post<null>("/api/auth/logout/");
export const getMe = () => api.get<LoginResponseDTO>("/api/auth/me/");