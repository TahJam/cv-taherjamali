/**
 * Shared primitives for the inline-SVG diagrams in case studies. Colors are theme
 * tokens, so every diagram follows light/dark without its own palette.
 */

import { C } from './diagram-tokens'

export function Box({ x, y, w, h, title, lines = [], stroke = C.border }: { x: number; y: number; w: number; h: number; title: string; lines?: string[]; stroke?: string }) {
  const top = y + h / 2 - (lines.length * 15) / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={C.card} stroke={stroke} strokeWidth={1.5} />
      <text x={x + w / 2} y={top + 4} textAnchor="middle" fontSize={13} fontWeight={600} fill={C.fg}>{title}</text>
      {lines.map((l, i) => (
        <text key={l} x={x + w / 2} y={top + 21 + i * 15} textAnchor="middle" fontSize={11} fill={C.muted}>{l}</text>
      ))}
    </g>
  )
}

/** Arrowhead marker; reference it as `url(#<id>)`. Ids must be unique per page. */
export function ArrowMarker({ id }: { id: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
      <path d="M0,0 L10,5 L0,10 z" fill={C.muted} />
    </marker>
  )
}
