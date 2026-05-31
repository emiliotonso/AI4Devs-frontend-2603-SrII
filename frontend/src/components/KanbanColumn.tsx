import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import CandidateCard from './CandidateCard';
import { Candidate } from '../services/positionService';

interface Props {
    stepId: number;
    stepName: string;
    candidates: Candidate[];
}

const KanbanColumn: React.FC<Props> = ({ stepId, stepName, candidates }) => {
    const { setNodeRef, isOver } = useDroppable({ id: String(stepId) });

    return (
        <div
            className="kanban-column"
            style={{
                flex: '0 0 260px',
                background: isOver ? '#e8f4fe' : '#f2f2f7',
                borderRadius: 16,
                padding: '16px 14px',
                minHeight: 200,
                border: `2px solid ${isOver ? '#4a90e2' : 'transparent'}`,
                transition: 'border-color 0.15s, background 0.15s',
            }}
            ref={setNodeRef}
        >
            {/* Column title */}
            <div
                style={{
                    fontWeight: 700,
                    fontSize: 17,
                    color: '#1c1c1e',
                    marginBottom: 14,
                    paddingLeft: 2,
                }}
            >
                {stepName}
            </div>

            {/* Cards */}
            {candidates.map((c, i) => (
                <CandidateCard
                    key={`${stepId}-${i}-${c.fullName}`}
                    id={`${stepId}::${i}::${c.fullName}`}
                    candidate={c}
                />
            ))}

            {candidates.length === 0 && (
                <div
                    style={{
                        textAlign: 'center',
                        color: '#b0b0b8',
                        fontSize: 13,
                        marginTop: 24,
                        padding: '10px 8px',
                        border: '1.5px dashed #c8c8d0',
                        borderRadius: 8,
                    }}
                >
                    Sin candidatos
                </div>
            )}
        </div>
    );
};

export default KanbanColumn;
