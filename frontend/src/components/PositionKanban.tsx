import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    DndContext,
    DragEndEvent,
    DragOverlay,
    DragStartEvent,
    MouseSensor,
    TouchSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { Alert, Button, Spinner } from 'react-bootstrap';
import { ArrowLeft } from 'react-bootstrap-icons';
import {
    Candidate,
    InterviewStep,
    getCandidates,
    getInterviewFlow,
    updateCandidateStage,
} from '../services/positionService';
import KanbanColumn from './KanbanColumn';
import CandidateCard from './CandidateCard';

// ── Helpers ────────────────────────────────────────────────────────────────

function parseDragId(id: string): { stepId: number; index: number; fullName: string } | null {
    const parts = id.split('::');
    if (parts.length < 3) return null;
    return {
        stepId: parseInt(parts[0]),
        index: parseInt(parts[1]),
        fullName: parts.slice(2).join('::'),
    };
}

// ── Component ──────────────────────────────────────────────────────────────

const PositionKanban: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const positionId = parseInt(id ?? '0');

    const [positionName, setPositionName] = useState('');
    const [steps, setSteps] = useState<InterviewStep[]>([]);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [dndError, setDndError] = useState<string | null>(null);
    const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);

    const sensors = useSensors(
        useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
        useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
    );

    useEffect(() => {
        if (!positionId) {
            setError('ID de posición inválido.');
            setLoading(false);
            return;
        }
        Promise.all([getInterviewFlow(positionId), getCandidates(positionId)])
            .then(([flowData, candidateData]) => {
                setPositionName(flowData.positionName);
                const sorted = [...flowData.interviewFlow.interviewSteps].sort(
                    (a, b) => a.orderIndex - b.orderIndex
                );
                setSteps(sorted);
                setCandidates(candidateData);
            })
            .catch((err: Error) => setError(err.message))
            .finally(() => setLoading(false));
    }, [positionId]);

    const handleDragStart = useCallback(
        (event: DragStartEvent) => {
            const parsed = parseDragId(String(event.active.id));
            if (!parsed) return;
            const sourceStep = steps.find((s) => s.id === parsed.stepId);
            if (!sourceStep) return;
            const inSource = candidates.filter((c) => c.currentInterviewStep === sourceStep.name);
            setActiveCandidate(inSource[parsed.index] ?? null);
        },
        [candidates, steps]
    );

    const handleDragEnd = useCallback(
        async (event: DragEndEvent) => {
            setActiveCandidate(null);
            const { active, over } = event;
            if (!over) return;

            const parsed = parseDragId(String(active.id));
            const targetStepId = parseInt(String(over.id));
            if (!parsed || isNaN(targetStepId) || parsed.stepId === targetStepId) return;

            const targetStep = steps.find((s) => s.id === targetStepId);
            if (!targetStep) return;

            const candidatesInSource = candidates.filter(
                (c) => steps.find((s) => s.name === c.currentInterviewStep)?.id === parsed.stepId
            );
            const dragged = candidatesInSource[parsed.index];
            if (!dragged) return;

            const previous = [...candidates];
            setCandidates((prev) =>
                prev.map((c) =>
                    c === dragged ? { ...c, currentInterviewStep: targetStep.name } : c
                )
            );
            setDndError(null);

            try {
                await updateCandidateStage(
                    dragged.candidateId ?? 0,
                    dragged.applicationId ?? 0,
                    targetStepId
                );
            } catch (err) {
                setCandidates(previous);
                setDndError(
                    err instanceof Error
                        ? `No se pudo mover el candidato: ${err.message}`
                        : 'Error al mover el candidato. Intenta de nuevo.'
                );
            }
        },
        [candidates, steps]
    );

    // ── Loading ────────────────────────────────────────────────────────────
    if (loading) {
        return (
            <div
                style={{
                    height: '60vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexDirection: 'column',
                    gap: 12,
                    color: '#888',
                    background: '#e5e5ea',
                }}
            >
                <Spinner animation="border" />
                <span style={{ fontSize: 14 }}>Cargando posición…</span>
            </div>
        );
    }

    // ── Error ──────────────────────────────────────────────────────────────
    if (error) {
        return (
            <div style={{ padding: 32 }}>
                <Alert variant="danger">
                    <Alert.Heading>No se pudo cargar la posición</Alert.Heading>
                    <p>{error}</p>
                    <Button variant="outline-danger" onClick={() => navigate('/positions')}>
                        Volver al listado
                    </Button>
                </Alert>
            </div>
        );
    }

    const candidatesByStep = (step: InterviewStep): Candidate[] =>
        candidates.filter((c) => c.currentInterviewStep === step.name);

    // ── Render ─────────────────────────────────────────────────────────────
    return (
        <div style={{ minHeight: '100vh', background: '#e5e5ea', padding: '32px 28px' }}>

            {/* ── Header: back arrow + position title ── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 28 }}>
                <button
                    onClick={() => navigate('/positions')}
                    aria-label="Volver al listado"
                    style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 4,
                        display: 'flex',
                        alignItems: 'center',
                        color: '#3a3a3c',
                    }}
                >
                    <ArrowLeft size={22} />
                </button>
                <h1
                    style={{
                        fontSize: 26,
                        fontWeight: 800,
                        margin: 0,
                        color: '#1c1c1e',
                        letterSpacing: '-0.3px',
                    }}
                >
                    {positionName}
                </h1>
            </div>

            {/* ── DnD error ── */}
            {dndError && (
                <Alert
                    variant="warning"
                    dismissible
                    onClose={() => setDndError(null)}
                    className="mb-3"
                >
                    {dndError}
                </Alert>
            )}

            {/* ── Kanban board ── */}
            <DndContext
                sensors={sensors}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onDragCancel={() => setActiveCandidate(null)}
            >
                <div className="kanban-board">
                    {steps.map((step) => (
                        <KanbanColumn
                            key={step.id}
                            stepId={step.id}
                            stepName={step.name}
                            candidates={candidatesByStep(step)}
                        />
                    ))}
                </div>

                <DragOverlay>
                    {activeCandidate ? (
                        <CandidateCard candidate={activeCandidate} id="overlay" />
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    );
};

export default PositionKanban;
