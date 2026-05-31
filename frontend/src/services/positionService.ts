const API_BASE = 'http://localhost:3010';

// ── Types ──────────────────────────────────────────────────────────────────

export interface InterviewStep {
    id: number;
    interviewFlowId: number;
    interviewTypeId: number;
    name: string;
    orderIndex: number;
}

export interface InterviewFlow {
    id: number;
    description: string;
    interviewSteps: InterviewStep[];
}

export interface InterviewFlowResponse {
    positionName: string;
    interviewFlow: InterviewFlow;
}

export interface Candidate {
    fullName: string;
    currentInterviewStep: string;
    averageScore: number | null;
    applicationId?: number;
    candidateId?: number;
}

export interface UpdateStagePayload {
    applicationId: string;
    currentInterviewStep: string;
}

// ── Helpers ────────────────────────────────────────────────────────────────

async function request<T>(url: string, options?: RequestInit): Promise<T> {
    const res = await fetch(url, options);
    if (!res.ok) {
        const text = await res.text().catch(() => res.statusText);
        throw new Error(`${res.status} ${res.statusText}: ${text}`);
    }
    return res.json() as Promise<T>;
}

// ── Service functions ──────────────────────────────────────────────────────

export const getInterviewFlow = (positionId: number): Promise<InterviewFlowResponse> =>
    request<InterviewFlowResponse>(`${API_BASE}/positions/${positionId}/interviewFlow`);

export const getCandidates = (positionId: number): Promise<Candidate[]> =>
    request<Candidate[]>(`${API_BASE}/positions/${positionId}/candidates`);

export const updateCandidateStage = (
    candidateId: number,
    applicationId: number,
    stepId: number
): Promise<void> =>
    request<void>(`${API_BASE}/candidates/${candidateId}/stage`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            applicationId: String(applicationId),
            currentInterviewStep: String(stepId),
        }),
    });
