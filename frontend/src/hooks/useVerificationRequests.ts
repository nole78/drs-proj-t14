import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { approve, create, deny, list, mine } from '../api/verificationRequests'
import { VerificationStatus } from '../dtos/verificationRequest'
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

// Live updates over the WebSocket (docs/decisions.md, 2026-12-21). Mounted once for the whole app
// (components/verification/VerificationEvents.tsx), so every page hears them, the map included.
// Events and reconnects only invalidate the cache, so the data always comes from the server.
export function useVerificationRequestEvents() {
  const invalidate = useInvalidateVerificationRequests()

  useSocketEvent('connect', invalidate)
  useSocketEvent('verification_request:created', invalidate)
  useSocketEvent('verification_request:reviewed', invalidate)
}

// A fisherman whose latest request was accepted is already an author on the backend, but their
// token still says fisherman. Swaps it once, whether the decision arrived live (the event refetches
// the requests) or while no tab was open (the requests load on the next visit).
export function useAuthorRoleSync() {
  const { token, claims } = useSession()
  const isFisherman = claims?.role === UserRole.FISHERMAN
  const mine = useMyVerificationRequests(isFisherman)
  const { mutate: refreshToken } = useRefreshToken()
  const accepted = isFisherman && mine.data?.[0]?.status === VerificationStatus.ACCEPTED
  // The token already swapped (or tried), so a failed swap is not retried in a loop
  const swappedToken = useRef<string | null>(null)

  useEffect(() => {
    if (!accepted || !token || swappedToken.current === token) return
    swappedToken.current = token
    refreshToken()
  }, [accepted, token, refreshToken])
}
