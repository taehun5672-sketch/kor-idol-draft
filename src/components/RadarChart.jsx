import React from 'react';
import { STAT_META } from '../data/idols';

/**
 * 5-Axis Radar Chart SVG for Comparing Two Clubs across 5 Core Stats
 */
export default function RadarChart({ teamA, teamB, statsA, statsB, size = 300 }) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const minVal = 70;
  const maxVal = 100;

  const getPoint = (index, value) => {
    const angle = (Math.PI * 2 * index) / STAT_META.length - Math.PI / 2;
    const norm = Math.max(0.08, Math.min(1, (value - minVal) / (maxVal - minVal)));
    return {
      x: cx + Math.cos(angle) * radius * norm,
      y: cy + Math.sin(angle) * radius * norm
    };
  };

  const buildPolygon = (statsObj) =>
    STAT_META.map((s, idx) => {
      const pt = getPoint(idx, statsObj?.[s.key] || minVal);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    }).join(' ');

  const rings = [75, 80, 85, 90, 95, 100];

  return (
    <div className="flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
      >
        {/* Concentric Pentagon Grid */}
        {rings.map((val) => {
          const pts = STAT_META.map((_, idx) => {
            const pt = getPoint(idx, val);
            return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={val}
              points={pts}
              fill="none"
              stroke={val === 100 ? '#475569' : '#25314d'}
              strokeWidth={val === 100 ? 1.5 : 1}
              strokeDasharray={val % 10 === 0 ? undefined : '3 3'}
            />
          );
        })}

        {/* Axis Spokes & Labels */}
        {STAT_META.map((s, idx) => {
          const outer = getPoint(idx, maxVal);
          const angle = (Math.PI * 2 * idx) / STAT_META.length - Math.PI / 2;
          const lx = cx + Math.cos(angle) * (radius + 28);
          const ly = cy + Math.sin(angle) * (radius + 24);
          return (
            <g key={s.key}>
              <line x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#2b385a" strokeWidth="1.2" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#e2e8f0"
                fontSize="12"
                fontWeight="800"
              >
                {s.label}
              </text>
            </g>
          );
        })}

        {/* Team A Polygon (Cyan) */}
        {statsA && (
          <g>
            <polygon
              points={buildPolygon(statsA)}
              fill="rgba(34, 211, 238, 0.28)"
              stroke="#22d3ee"
              strokeWidth="2.6"
            />
            {STAT_META.map((s, idx) => {
              const pt = getPoint(idx, statsA[s.key] || minVal);
              return <circle key={s.key} cx={pt.x} cy={pt.y} r="4" fill="#22d3ee" stroke="#0b0e17" strokeWidth="1.5" />;
            })}
          </g>
        )}

        {/* Team B Polygon (Pink) */}
        {statsB && (
          <g>
            <polygon
              points={buildPolygon(statsB)}
              fill="rgba(244, 114, 182, 0.26)"
              stroke="#f472b6"
              strokeWidth="2.6"
            />
            {STAT_META.map((s, idx) => {
              const pt = getPoint(idx, statsB[s.key] || minVal);
              return <circle key={s.key} cx={pt.x} cy={pt.y} r="4" fill="#f472b6" stroke="#0b0e17" strokeWidth="1.5" />;
            })}
          </g>
        )}
      </svg>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-bold">
        {teamA && (
          <div className="flex items-center gap-1.5 text-cyan-300">
            <span className="h-3 w-3 rounded-full bg-cyan-400" />
            <span>{teamA.name}</span>
          </div>
        )}
        {teamB && (
          <div className="flex items-center gap-1.5 text-pink-300">
            <span className="h-3 w-3 rounded-full bg-pink-400" />
            <span>{teamB.name}</span>
          </div>
        )}
      </div>
    </div>
  );
}
