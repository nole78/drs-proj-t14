import type { FishDTO } from '../dtos/fish'
import { api } from './httpClient'

export const getFish = () => api.get<FishDTO[]>('/api/fish')
