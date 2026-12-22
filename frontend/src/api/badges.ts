import type { BadgeDTO } from '../dtos/badge'
import { api } from './httpClient'

export const getBadges = () => api.get<BadgeDTO[]>('/api/badges')
