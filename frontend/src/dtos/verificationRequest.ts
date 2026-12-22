
export const VerificationStatus = {
    PENDING: 'pending',
    ACCEPTED: 'accepted',
    DENIED: 'denied'
} as const 
export type VerificationStatus = (typeof VerificationStatus)[keyof typeof VerificationStatus] 

export type VerificationRequestDTO = {
    id: number
    requester_id: number
    requester_name: string
    requester_surname: string
    requester_email: string
    reviewer_id: number | null
    status: VerificationStatus
    reason: string | null
    created_at: string 
    reviewed_at: string | null
}