import api from './api'

import type {
  AssignmentPageResponse,
  MissionProgressResponse,
  MissionUpdateStatus,
  UpdateMissionStatusRequest,
} from '../types/assignment'

const BASE_PATH = '/responder/assignments'

export async function getMyAssignments(
  page = 0,
  size = 20,
): Promise<AssignmentPageResponse> {
  const response = await api.get<
    AssignmentPageResponse
  >(`${BASE_PATH}/my`, {
    params: {
      page,
      size,
    },
  })

  return response.data
}

export async function updateMissionStatus(
  assignmentId: number,
  status: MissionUpdateStatus,
): Promise<MissionProgressResponse> {
  const request: UpdateMissionStatusRequest = {
    status,
  }

  const response = await api.patch<
    MissionProgressResponse
  >(`${BASE_PATH}/${assignmentId}/status`, request)

  return response.data
}

export function startMission(
  assignmentId: number,
): Promise<MissionProgressResponse> {
  return updateMissionStatus(
    assignmentId,
    'IN_PROGRESS',
  )
}

export function resolveMission(
  assignmentId: number,
): Promise<MissionProgressResponse> {
  return updateMissionStatus(
    assignmentId,
    'RESOLVED',
  )
}
