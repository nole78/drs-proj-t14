import type { VerificationRequestDTO } from "../dtos/verificationRequests";
import { api } from "./httpClient";

export const create = () => api.post<VerificationRequestDTO>(`/api/verification-requests`);
export const list = (status: string)=> {
  const query = status ? `?status=${status}` : ''
  return api.get<VerificationRequestDTO[]>(`/api/verification-requests${query}`)
}
export const approve = (requestId: number) => api.post<VerificationRequestDTO>(`/api/verification-requests/${requestId}/approve`);
export const deny = (requestId: number, reason: string) => api.post<VerificationRequestDTO>(`/api/verification-requests/${requestId}/deny`, {reason});
export const me = () => api.get<VerificationRequestDTO>(`/api/verification-requests/me`);