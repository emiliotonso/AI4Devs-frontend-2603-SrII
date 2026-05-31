import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Candidate } from '../services/positionService';

interface Props {
    candidate: Candidate;
    id: string;
}

const MAX_SCORE = 5;

const ScoreDots: React.FC<{ score: number | null }> = ({ score }) => {
    const filled = Math.round(Math.min(Math.max(score ?? 0, 0), MAX_SCORE));
    return (
        <div style={{ display: 'flex', gap: 4, marginTop: 6 }}>
            {Array.from({ length: MAX_SCORE }).map((_, i) => (
                <div
                    key={i}
                    style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        background: i < filled ? '#34c759' : '#d1d1d6',
                        flexShrink: 0,
                    }}
                />
            ))}
        </div>
    );
};

const CandidateCard: React.FC<Props> = ({ candidate, id }) => {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });

    const style: React.CSSProperties = {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.4 : 1,
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',
        position: 'relative',
        zIndex: isDragging ? 999 : 'auto',
    };

    return (
        <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
            <div
                style={{
                    background: '#ffffff',
                    borderRadius: 10,
                    padding: '12px 14px',
                    marginBottom: 10,
                    boxShadow: isDragging
                        ? '0 10px 24px rgba(0,0,0,0.18)'
                        : '0 1px 4px rgba(0,0,0,0.10)',
                    transition: 'box-shadow 0.15s',
                }}
            >
                <div style={{ fontWeight: 600, fontSize: 15, color: '#1c1c1e' }}>
                    {candidate.fullName}
                </div>
                <ScoreDots score={candidate.averageScore} />
            </div>
        </div>
    );
};

export default CandidateCard;
