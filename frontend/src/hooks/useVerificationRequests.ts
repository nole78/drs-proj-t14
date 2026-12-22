import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { approve, create, deny, list, mine } from '../api/verificationRequests'
import { VerificationStatus, type VerificationRequestDTO } from '../dtos/verificationRequests'
import { UserRole } from '../dtos/user'
import { useRefreshToken } from './useAuth'
import { useSession } from './useSession'
import { useSocketEvent } from './useSocket'

export const verificationRequestKeys = {
  all: ['verification-requests'] as const,
  list: (status?: VerificationStatus) => [...verificationRequestKeys.all, 'list', status ?? 'all'] as const,
  mine: () => [...verificationRequestKeys.all, 'mine'] as const,
}

// Admin only
export function useVerificationRequests(status?: VerificationStatus, enabled = true) {
  return useQuery({
    queryKey: verificationRequestKeys.list(status),
    queryFn: () => list(status),
    enabled,
  })
}

// Fisherman and author only: all their requests, newest first
export function useMyVerificationRequests(enabled = true) {
  return useQuery({
    queryKey: verificationRequestKeys.mine(),
    queryFn: mine,
    enabled,
  })
}

function useInvalidateVerificationRequests() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: verificationRequestKeys.all })
}

export function useCreateVerificationRequest() {
  const invalidate = useInvalidateVerificationRequests()
  return useMutation({ mutationFn: create, onSuccess: invalidate })
}

export function useApproveVerificationRequest() {
  const invalidate = useInvalidateVerificationRequests()
  return useMutation({ mutationFn: approve, onSuccess: invalidate })
}

export function useDenyVerificationRequest() {
  const invalidate = useInvalidateVerificationRequests()
  return useMutation({
    mutationFn: ({ requestId, reason }: { requestId: number; reason: string }) => deny(requestId, reason),
    onSuccess: invalidate,
  })
}

// Live updates over the WebSocket (docs/decisions.md, 2026-12-21). Mount it once, while logged in.
// Events and reconnects only invalidate the cache, so the data always comes from the server.
export function useVerificationRequestEvents() {
  const { claims } = useSession()
  const refreshToken = useRefreshToken()
  const invalidate = useInvalidateVerificationRequests()

  useSocketEvent('connect', invalidate)
  useSocketEvent('verification_request:created', invalidate)
  useSocketEvent<VerificationRequestDTO>('verification_request:reviewed', (request) => {
    invalidate()
    // The fisherman just became an author: their token still says fisherman
    const isMine = claims !== null && String(request.requester_id) === claims.sub
    if (isMine && request.status === VerificationStatus.ACCEPTED && claims.role === UserRole.FISHERMAN) {
      refreshToken.mutate()
    }
  })
}
