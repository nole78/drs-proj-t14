import type { VerificationRequestDTO, VerificationStatus } from "../dtos/verificationRequests";
import { api } from "./httpClient";

export const create = () => api.post<VerificationRequestDTO>(`/api/verification-requests`);
// Without a status the backend returns requests of every status
export const list = (status?: VerificationStatus) => {
  const query = status ? `?status=${status}` : ''
  return api.get<VerificationRequestDTO[]>(`/api/verification-requests${query}`)
}
export const approve = (requestId: number) => api.post<VerificationRequestDTO>(`/api/verification-requests/${requestId}/approve`);
export const deny = (requestId: number, reason: string) => api.post<VerificationRequestDTO>(`/api/verification-requests/${requestId}/deny`, {reason});
// The user's latest request, null if they never sent one
export const me = () => api.get<VerificationRequestDTO | null>(`/api/verification-requests/me`);
// All of the user's requests, newest first
export const mine = () => api.get<VerificationRequestDTO[]>(`/api/verification-requests/me/all`);
