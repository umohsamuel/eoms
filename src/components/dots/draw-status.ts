import type { RequestStatus } from "@/lib/contracts";

export const STATUS_COLORS = ["tangerine", "lilac", "green", "edge"] as const;
export type StatusColors = Record<(typeof STATUS_COLORS)[number], string>;

/**
 * The canvas version of the status glyphs in components/ui/status.tsx.
 * `turn` squeezes the disc sideways, as if it were partway through a flip.
 */
export function drawStatus(
  context: CanvasRenderingContext2D,
  status: RequestStatus,
  x: number,
  y: number,
  radius: number,
  colors: StatusColors,
  turn = 1,
): void {
  const line = Math.max(1, radius * 0.24);
  context.save();
  context.translate(x, y);
  context.scale(Math.max(0.02, turn), 1);
  context.lineWidth = line;

  if (status === "completed") {
    context.fillStyle = colors.green;
    circle(context, radius);
    context.fill();
  } else if (status === "cancelled") {
    context.strokeStyle = colors.edge;
    context.lineWidth = line * 0.7;
    circle(context, radius - line / 2);
    const reach = radius * 0.62;
    context.moveTo(-reach, reach);
    context.lineTo(reach, -reach);
    context.stroke();
  } else {
    const color = status === "pending" ? colors.tangerine : colors.lilac;
    context.strokeStyle = color;
    context.fillStyle = color;
    circle(context, radius - line / 2);
    context.stroke();
    context.beginPath();
    if (status === "pending") context.arc(0, 0, radius * 0.46, 0, Math.PI * 2);
    else context.arc(0, 0, radius * 0.62, -Math.PI / 2, Math.PI / 2);
    context.fill();
  }
  context.restore();
}

function circle(context: CanvasRenderingContext2D, radius: number): void {
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
}
