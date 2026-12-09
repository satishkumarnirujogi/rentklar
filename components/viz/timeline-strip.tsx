"use client";

interface TimelineStripProps {
  title: string;
  periodEnd: string;
  receivedOn: string;
  todayIso: string;
  deadline: string;
  daysLeftLabel: string;
  labels: {
    periodEnd: string;
    received: string;
    today: string;
    deadline: string;
  };
}

/** Custom SVG horizontal timeline from billing period end to the 12-month objection deadline. */
export function TimelineStrip({
  title,
  periodEnd,
  receivedOn,
  todayIso,
  deadline,
  daysLeftLabel,
  labels,
}: TimelineStripProps) {
  const nodes = [
    { x: 55, label: labels.periodEnd, date: periodEnd, accent: "#6B6B6B" },
    { x: 205, label: labels.received, date: receivedOn, accent: "#1A1A1A" },
    { x: 375, label: labels.today, date: todayIso, accent: "#1F4FD8" },
    { x: 545, label: labels.deadline, date: deadline, accent: "#C93B3B" },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-[#6B6B6B]">{title}</span>
        <span className="text-base font-semibold text-[#1A1A1A] tabular-nums">
          {daysLeftLabel}
        </span>
      </div>
      <svg
        viewBox="0 0 600 84"
        className="w-full"
        role="img"
        aria-label={title}
      >
        <line
          x1="55"
          y1="32"
          x2="545"
          y2="32"
          stroke="#E5E5E0"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {nodes.map((node) => (
          <g key={node.label}>
            <circle cx={node.x} cy="32" r="7" fill={node.accent} />
            <text
              x={node.x}
              y="16"
              textAnchor="middle"
              fill="#6B6B6B"
              fontSize="12"
            >
              {node.label}
            </text>
            <text
              x={node.x}
              y="64"
              textAnchor="middle"
              fill="#1A1A1A"
              fontSize="12"
              fontWeight="600"
            >
              {node.date}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
