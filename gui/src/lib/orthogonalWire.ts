import type { Edge, Node } from '@xyflow/react'

export type Waypoint = { x: number; y: number }
export type AnchorSide = 'left' | 'right' | 'top' | 'bottom'

export type WireAnchor =
  | { kind: 'node'; nodeId: string; side: AnchorSide; ratio: number }
  | { kind: 'point'; x: number; y: number; junction?: boolean }

export type ResolvedEndpoint = {
  x: number
  y: number
  side?: AnchorSide
  junction?: boolean
}

export type NodeRect = {
  id: string
  x: number
  y: number
  width: number
  height: number
  isNote?: boolean
}

export type SnapResult = {
  anchor: WireAnchor
  point: Waypoint
  snapKind: 'pin' | 'junction' | 'free'
}

export const WIRE_GRID = 5
const STUB_LEN = 20

export function snapGrid(value: number, grid = WIRE_GRID): number {
  return Math.round(value / grid) * grid
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function getNodeRect<T extends { family?: string }>(node: Node<T>): NodeRect {
  const width =
    typeof node.width === 'number'
      ? node.width
      : typeof node.style?.width === 'number'
        ? node.style.width
        : node.measured?.width ?? 96
  const height =
    typeof node.height === 'number'
      ? node.height
      : typeof node.style?.height === 'number'
        ? node.style.height
        : node.measured?.height ?? 44
  return {
    id: node.id,
    x: node.position.x,
    y: node.position.y,
    width,
    height,
    isNote: node.data?.family === 'note',
  }
}

export function handleIdToSideAndRatio(handleId?: string | null): { side: AnchorSide; ratio: number } | null {
  if (!handleId) return null
  switch (handleId) {
    case 'left-1':
      return { side: 'left', ratio: 0.25 }
    case 'left':
      return { side: 'left', ratio: 0.5 }
    case 'left-2':
      return { side: 'left', ratio: 0.75 }
    case 'right-1':
      return { side: 'right', ratio: 0.25 }
    case 'right':
      return { side: 'right', ratio: 0.5 }
    case 'right-2':
      return { side: 'right', ratio: 0.75 }
    case 'top':
      return { side: 'top', ratio: 0.5 }
    case 'bottom':
      return { side: 'bottom', ratio: 0.5 }
    default:
      return null
  }
}

export function inferDefaultSides(sourceRect: NodeRect, targetRect: NodeRect): {
  sourceSide: AnchorSide
  targetSide: AnchorSide
} {
  const scx = sourceRect.x + sourceRect.width / 2
  const scy = sourceRect.y + sourceRect.height / 2
  const tcx = targetRect.x + targetRect.width / 2
  const tcy = targetRect.y + targetRect.height / 2
  const dx = tcx - scx
  const dy = tcy - scy

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { sourceSide: 'right', targetSide: 'left' }
      : { sourceSide: 'left', targetSide: 'right' }
  }
  return dy >= 0
    ? { sourceSide: 'bottom', targetSide: 'top' }
    : { sourceSide: 'top', targetSide: 'bottom' }
}

export function resolveSidePoint(rect: NodeRect, side: AnchorSide, ratio: number): ResolvedEndpoint {
  const r = clamp(ratio, 0.05, 0.95)
  switch (side) {
    case 'left':
      return { x: snapGrid(rect.x), y: snapGrid(rect.y + rect.height * r), side: 'left' }
    case 'right':
      return { x: snapGrid(rect.x + rect.width), y: snapGrid(rect.y + rect.height * r), side: 'right' }
    case 'top':
      return { x: snapGrid(rect.x + rect.width * r), y: snapGrid(rect.y), side: 'top' }
    case 'bottom':
      return { x: snapGrid(rect.x + rect.width * r), y: snapGrid(rect.y + rect.height), side: 'bottom' }
  }
}

export function resolveWireAnchor(
  anchor: WireAnchor | undefined,
  fallbackNodeId: string,
  fallbackSide: AnchorSide,
  fallbackRatio: number,
  rectMap: Map<string, NodeRect>,
): ResolvedEndpoint {
  if (anchor) {
    if (anchor.kind === 'point') {
      return { x: snapGrid(anchor.x), y: snapGrid(anchor.y), junction: anchor.junction }
    }
    const rect = rectMap.get(anchor.nodeId)
    if (rect) {
      return resolveSidePoint(rect, anchor.side, anchor.ratio)
    }
  }
  const fallbackRect = rectMap.get(fallbackNodeId)
  if (fallbackRect) {
    return resolveSidePoint(fallbackRect, fallbackSide, fallbackRatio)
  }
  return { x: 0, y: 0, side: fallbackSide }
}

function isHorizontalSide(side?: AnchorSide): boolean {
  return side === 'left' || side === 'right'
}

function isVerticalSide(side?: AnchorSide): boolean {
  return side === 'top' || side === 'bottom'
}

function sideDir(side?: AnchorSide): Waypoint {
  switch (side) {
    case 'left':
      return { x: -1, y: 0 }
    case 'right':
      return { x: 1, y: 0 }
    case 'top':
      return { x: 0, y: -1 }
    case 'bottom':
      return { x: 0, y: 1 }
    default:
      return { x: 0, y: 0 }
  }
}

export function simplifyOrthogonalPoly(poly: Waypoint[]): Waypoint[] {
  if (poly.length <= 2) return poly
  const dedup: Waypoint[] = [poly[0]]
  for (let i = 1; i < poly.length; i++) {
    const prev = dedup[dedup.length - 1]
    const cur = poly[i]
    if (prev.x !== cur.x || prev.y !== cur.y) {
      dedup.push(cur)
    }
  }
  if (dedup.length <= 2) return dedup
  const out: Waypoint[] = [dedup[0]]
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1]
    const b = dedup[i]
    const c = dedup[i + 1]
    const collinearX = a.x === b.x && b.x === c.x
    const collinearY = a.y === b.y && b.y === c.y
    if (!collinearX && !collinearY) {
      out.push(b)
    }
  }
  out.push(dedup[dedup.length - 1])
  return out
}

export function computeAutoOrthogonalPoly(start: ResolvedEndpoint, end: ResolvedEndpoint): Waypoint[] {
  const sx = snapGrid(start.x)
  const sy = snapGrid(start.y)
  const tx = snapGrid(end.x)
  const ty = snapGrid(end.y)
  const s = { x: sx, y: sy }
  const t = { x: tx, y: ty }

  if (sx === tx || sy === ty) {
    const sDir = sideDir(start.side)
    const tDir = sideDir(end.side)
    const blockedHoriz =
      sy === ty &&
      ((sDir.x > 0 && tx < sx) || (sDir.x < 0 && tx > sx) || (tDir.x > 0 && sx < tx) || (tDir.x < 0 && sx > tx))
    const blockedVert =
      sx === tx &&
      ((sDir.y > 0 && ty < sy) || (sDir.y < 0 && ty > sy) || (tDir.y > 0 && sy < ty) || (tDir.y < 0 && sy > ty))
    if (!blockedHoriz && !blockedVert) {
      return [s, t]
    }
  }

  const sHoriz = start.side ? isHorizontalSide(start.side) : Math.abs(tx - sx) >= Math.abs(ty - sy)
  const tHoriz = end.side ? isHorizontalSide(end.side) : Math.abs(tx - sx) >= Math.abs(ty - sy)
  const sVert = start.side ? isVerticalSide(start.side) : !sHoriz
  const tVert = end.side ? isVerticalSide(end.side) : !tHoriz

  // L-bend when one end is horizontal and the other is vertical
  if (sHoriz && tVert) {
    const sDir = sideDir(start.side)
    const tDir = sideDir(end.side)
    const sOk = sDir.x === 0 || (tx - sx) * sDir.x >= 0
    const tOk = tDir.y === 0 || (sy - ty) * tDir.y >= 0
    if (sOk && tOk) {
      return simplifyOrthogonalPoly([s, { x: tx, y: sy }, t])
    }
  }

  if (sVert && tHoriz) {
    const sDir = sideDir(start.side)
    const tDir = sideDir(end.side)
    const sOk = sDir.y === 0 || (ty - sy) * sDir.y >= 0
    const tOk = tDir.x === 0 || (sx - tx) * tDir.x >= 0
    if (sOk && tOk) {
      return simplifyOrthogonalPoly([s, { x: sx, y: ty }, t])
    }
  }

  if (sHoriz && tHoriz) {
    const sDir = sideDir(start.side)
    const tDir = sideDir(end.side)
    if (start.side === end.side && sDir.x !== 0) {
      const outerX = sDir.x > 0 ? Math.max(sx, tx) + STUB_LEN : Math.min(sx, tx) - STUB_LEN
      return simplifyOrthogonalPoly([s, { x: snapGrid(outerX), y: sy }, { x: snapGrid(outerX), y: ty }, t])
    }
    const facingForward =
      (sDir.x >= 0 && tDir.x <= 0 && tx >= sx + STUB_LEN) ||
      (sDir.x <= 0 && tDir.x >= 0 && tx <= sx - STUB_LEN) ||
      (sDir.x === 0 && tDir.x === 0)
    if (facingForward) {
      const midX = snapGrid((sx + tx) / 2)
      return simplifyOrthogonalPoly([s, { x: midX, y: sy }, { x: midX, y: ty }, t])
    }
    const stubStart = snapGrid(sx + (sDir.x || 1) * STUB_LEN)
    const stubEnd = snapGrid(tx + (tDir.x || -1) * STUB_LEN)
    const midY = snapGrid((sy + ty) / 2)
    return simplifyOrthogonalPoly([
      s,
      { x: stubStart, y: sy },
      { x: stubStart, y: midY },
      { x: stubEnd, y: midY },
      { x: stubEnd, y: ty },
      t,
    ])
  }

  // Both vertical (or fallback)
  const sDir = sideDir(start.side)
  const tDir = sideDir(end.side)
  if (start.side === end.side && sDir.y !== 0) {
    const outerY = sDir.y > 0 ? Math.max(sy, ty) + STUB_LEN : Math.min(sy, ty) - STUB_LEN
    return simplifyOrthogonalPoly([s, { x: sx, y: snapGrid(outerY) }, { x: tx, y: snapGrid(outerY) }, t])
  }
  const facingVert =
    (sDir.y >= 0 && tDir.y <= 0 && ty >= sy + STUB_LEN) ||
    (sDir.y <= 0 && tDir.y >= 0 && ty <= sy - STUB_LEN) ||
    (sDir.y === 0 && tDir.y === 0)
  if (facingVert) {
    const midY = snapGrid((sy + ty) / 2)
    return simplifyOrthogonalPoly([s, { x: sx, y: midY }, { x: tx, y: midY }, t])
  }
  const stubStartY = snapGrid(sy + (sDir.y || 1) * STUB_LEN)
  const stubEndY = snapGrid(ty + (tDir.y || -1) * STUB_LEN)
  const midX = snapGrid((sx + tx) / 2)
  return simplifyOrthogonalPoly([
    s,
    { x: sx, y: stubStartY },
    { x: midX, y: stubStartY },
    { x: midX, y: stubEndY },
    { x: tx, y: stubEndY },
    t,
  ])
}

/**
 * Reconciles stored internal orthogonal bends with current start & end endpoints
 * so that if a node is dragged/resized, the wire stays 100% orthogonal.
 */
export function buildOrthogonalPoly(
  start: ResolvedEndpoint,
  end: ResolvedEndpoint,
  bends?: Waypoint[],
): Waypoint[] {
  if (!bends || bends.length === 0) {
    return computeAutoOrthogonalPoly(start, end)
  }

  const s = { x: snapGrid(start.x), y: snapGrid(start.y) }
  const t = { x: snapGrid(end.x), y: snapGrid(end.y) }
  const pts = bends.map((b) => ({ x: snapGrid(b.x), y: snapGrid(b.y) }))

  // Ensure every internal transition pts[i] -> pts[i+1] is strictly orthogonal
  const orthoInternal: Waypoint[] = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const prev = orthoInternal[orthoInternal.length - 1]
    const cur = pts[i]
    if (prev.x !== cur.x && prev.y !== cur.y) {
      orthoInternal.push({ x: cur.x, y: prev.y })
    }
    orthoInternal.push(cur)
  }

  const first = orthoInternal[0]
  const prefix: Waypoint[] = [s]
  if (s.x !== first.x && s.y !== first.y) {
    if (orthoInternal.length >= 2) {
      const second = orthoInternal[1]
      if (first.x === second.x) {
        // first -> second is vertical, so s -> first should be horizontal
        orthoInternal[0] = { x: first.x, y: s.y }
      } else {
        // first -> second is horizontal, so s -> first should be vertical
        orthoInternal[0] = { x: s.x, y: first.y }
      }
    } else {
      const preferHoriz = start.side ? isHorizontalSide(start.side) : Math.abs(first.x - s.x) >= Math.abs(first.y - s.y)
      prefix.push(preferHoriz ? { x: first.x, y: s.y } : { x: s.x, y: first.y })
    }
  }

  const lastIdx = orthoInternal.length - 1
  const last = orthoInternal[lastIdx]
  const suffix: Waypoint[] = []
  if (last.x !== t.x && last.y !== t.y) {
    if (orthoInternal.length >= 2) {
      const prev = orthoInternal[lastIdx - 1]
      if (prev.x === last.x) {
        // prev -> last is vertical, so last -> t should be horizontal
        orthoInternal[lastIdx] = { x: last.x, y: t.y }
      } else {
        // prev -> last is horizontal, so last -> t should be vertical
        orthoInternal[lastIdx] = { x: t.x, y: last.y }
      }
    } else {
      const preferHoriz = end.side ? isHorizontalSide(end.side) : Math.abs(t.x - last.x) >= Math.abs(t.y - last.y)
      suffix.push(preferHoriz ? { x: last.x, y: t.y } : { x: t.x, y: last.y })
    }
  }
  suffix.push(t)

  return simplifyOrthogonalPoly([...prefix, ...orthoInternal, ...suffix])
}

/**
 * Slides segment `segIndex` (from poly[segIndex] to poly[segIndex + 1]) orthogonally,
 * mirroring Logisim's segment-drag behavior while keeping endpoints poly[0] and poly[last] anchored.
 */
export function moveOrthogonalSegment(
  initialPoly: Waypoint[],
  segIndex: number,
  cursor: Waypoint,
): Waypoint[] {
  if (segIndex < 0 || segIndex >= initialPoly.length - 1) return initialPoly
  const a = initialPoly[segIndex]
  const b = initialPoly[segIndex + 1]
  const isHoriz = a.y === b.y
  const lastIdx = initialPoly.length - 1

  if (isHoriz) {
    const newY = snapGrid(cursor.y)
    if (segIndex === 0 && segIndex + 1 === lastIdx) {
      return [a, { x: a.x, y: newY }, { x: b.x, y: newY }, b]
    }
    const pts = initialPoly.map((p) => ({ ...p }))
    const out: Waypoint[] = []
    for (let i = 0; i < pts.length; i++) {
      if (i === segIndex) {
        if (i === 0) {
          out.push(pts[0])
          out.push({ x: pts[0].x, y: newY })
        } else {
          out.push({ x: pts[i].x, y: newY })
        }
      } else if (i === segIndex + 1) {
        if (i === lastIdx) {
          out.push({ x: pts[lastIdx].x, y: newY })
          out.push(pts[lastIdx])
        } else {
          out.push({ x: pts[i].x, y: newY })
        }
      } else {
        out.push(pts[i])
      }
    }
    return out
  }

  // Vertical segment
  const newX = snapGrid(cursor.x)
  if (segIndex === 0 && segIndex + 1 === lastIdx) {
    return [a, { x: newX, y: a.y }, { x: newX, y: b.y }, b]
  }
  const pts = initialPoly.map((p) => ({ ...p }))
  const out: Waypoint[] = []
  for (let i = 0; i < pts.length; i++) {
    if (i === segIndex) {
      if (i === 0) {
        out.push(pts[0])
        out.push({ x: newX, y: pts[0].y })
      } else {
        out.push({ x: newX, y: pts[i].y })
      }
    } else if (i === segIndex + 1) {
      if (i === lastIdx) {
        out.push({ x: newX, y: pts[lastIdx].y })
        out.push(pts[lastIdx])
      } else {
        out.push({ x: newX, y: pts[i].y })
      }
    } else {
      out.push(pts[i])
    }
  }
  return out
}

/**
 * Splits an orthogonal segment at `clickPos` with a small step jog so the user
 * can shape two independent halves around obstacles.
 */
export function splitOrthogonalSegment(
  poly: Waypoint[],
  segIndex: number,
  clickPos: Waypoint,
): Waypoint[] {
  if (segIndex < 0 || segIndex >= poly.length - 1) return poly
  const a = poly[segIndex]
  const b = poly[segIndex + 1]
  const isHoriz = a.y === b.y
  const jog = 15

  if (isHoriz) {
    const minX = Math.min(a.x, b.x)
    const maxX = Math.max(a.x, b.x)
    if (maxX - minX < 20) return poly
    const splitX = clamp(snapGrid(clickPos.x), minX + 10, maxX - 10)
    const nextY = a.y + jog
    return [
      ...poly.slice(0, segIndex + 1),
      { x: splitX, y: a.y },
      { x: splitX, y: nextY },
      { x: b.x, y: nextY },
      ...poly.slice(segIndex + 1),
    ]
  }

  const minY = Math.min(a.y, b.y)
  const maxY = Math.max(a.y, b.y)
  if (maxY - minY < 20) return poly
  const splitY = clamp(snapGrid(clickPos.y), minY + 10, maxY - 10)
  const nextX = a.x + jog
  return [
    ...poly.slice(0, segIndex + 1),
    { x: a.x, y: splitY },
    { x: nextX, y: splitY },
    { x: nextX, y: b.y },
    ...poly.slice(segIndex + 1),
  ]
}

export function getPolylineMidpoint(poly: Waypoint[]): Waypoint {
  if (poly.length === 0) return { x: 0, y: 0 }
  if (poly.length === 1) return poly[0]
  let totalLen = 0
  const lens: number[] = []
  for (let i = 0; i < poly.length - 1; i++) {
    const len = Math.hypot(poly[i + 1].x - poly[i].x, poly[i + 1].y - poly[i].y)
    lens.push(len)
    totalLen += len
  }
  if (totalLen === 0) return poly[0]
  let acc = 0
  const half = totalLen / 2
  for (let i = 0; i < lens.length; i++) {
    if (acc + lens[i] >= half) {
      const t = lens[i] === 0 ? 0 : (half - acc) / lens[i]
      return {
        x: Math.round(poly[i].x + (poly[i + 1].x - poly[i].x) * t),
        y: Math.round(poly[i].y + (poly[i + 1].y - poly[i].y) * t),
      }
    }
    acc += lens[i]
  }
  return poly[Math.floor(poly.length / 2)]
}

/**
 * Snaps a cursor point in Logisim priority order:
 * 1) Nearest component border within `pinThreshold` -> locks pin onto component side + offset ratio
 * 2) Nearest existing orthogonal wire segment within `wireThreshold` -> creates T-junction point
 * 3) Free 5px grid point
 */
export function snapEndpointToCircuit(
  cursor: Waypoint,
  rects: NodeRect[],
  otherPolylines: Array<{ id: string; poly: Waypoint[] }>,
  pinThreshold = 16,
  wireThreshold = 10,
): SnapResult {
  let bestPin: { dist: number; anchor: WireAnchor; point: Waypoint } | null = null

  for (const rect of rects) {
    if (rect.isNote) continue
    const candidates: Array<{ side: AnchorSide; dist: number; ratio: number; pt: Waypoint }> = []

    // Left & Right borders
    if (cursor.y >= rect.y - pinThreshold && cursor.y <= rect.y + rect.height + pinThreshold) {
      const clampedY = clamp(snapGrid(cursor.y), rect.y + 4, rect.y + rect.height - 4)
      const ratio = clamp((clampedY - rect.y) / rect.height, 0.05, 0.95)
      candidates.push({
        side: 'left',
        dist: Math.hypot(cursor.x - rect.x, cursor.y - clampedY),
        ratio,
        pt: { x: snapGrid(rect.x), y: clampedY },
      })
      candidates.push({
        side: 'right',
        dist: Math.hypot(cursor.x - (rect.x + rect.width), cursor.y - clampedY),
        ratio,
        pt: { x: snapGrid(rect.x + rect.width), y: clampedY },
      })
    }

    // Top & Bottom borders
    if (cursor.x >= rect.x - pinThreshold && cursor.x <= rect.x + rect.width + pinThreshold) {
      const clampedX = clamp(snapGrid(cursor.x), rect.x + 4, rect.x + rect.width - 4)
      const ratio = clamp((clampedX - rect.x) / rect.width, 0.05, 0.95)
      candidates.push({
        side: 'top',
        dist: Math.hypot(cursor.x - clampedX, cursor.y - rect.y),
        ratio,
        pt: { x: clampedX, y: snapGrid(rect.y) },
      })
      candidates.push({
        side: 'bottom',
        dist: Math.hypot(cursor.x - clampedX, cursor.y - (rect.y + rect.height)),
        ratio,
        pt: { x: clampedX, y: snapGrid(rect.y + rect.height) },
      })
    }

    for (const c of candidates) {
      if (c.dist <= pinThreshold && (!bestPin || c.dist < bestPin.dist)) {
        bestPin = {
          dist: c.dist,
          anchor: { kind: 'node', nodeId: rect.id, side: c.side, ratio: Number(c.ratio.toFixed(4)) },
          point: c.pt,
        }
      }
    }
  }

  if (bestPin) {
    return { anchor: bestPin.anchor, point: bestPin.point, snapKind: 'pin' }
  }

  // Check T-junction against other wire segments
  let bestJunction: { dist: number; point: Waypoint } | null = null
  for (const item of otherPolylines) {
    const poly = item.poly
    for (let i = 0; i < poly.length - 1; i++) {
      const a = poly[i]
      const b = poly[i + 1]
      if (a.y === b.y) {
        const minX = Math.min(a.x, b.x)
        const maxX = Math.max(a.x, b.x)
        if (cursor.x >= minX - wireThreshold && cursor.x <= maxX + wireThreshold) {
          const projX = clamp(snapGrid(cursor.x), minX, maxX)
          const dist = Math.hypot(cursor.x - projX, cursor.y - a.y)
          if (dist <= wireThreshold && (!bestJunction || dist < bestJunction.dist)) {
            bestJunction = { dist, point: { x: projX, y: a.y } }
          }
        }
      } else if (a.x === b.x) {
        const minY = Math.min(a.y, b.y)
        const maxY = Math.max(a.y, b.y)
        if (cursor.y >= minY - wireThreshold && cursor.y <= maxY + wireThreshold) {
          const projY = clamp(snapGrid(cursor.y), minY, maxY)
          const dist = Math.hypot(cursor.x - a.x, cursor.y - projY)
          if (dist <= wireThreshold && (!bestJunction || dist < bestJunction.dist)) {
            bestJunction = { dist, point: { x: a.x, y: projY } }
          }
        }
      }
    }
  }

  if (bestJunction) {
    return {
      anchor: { kind: 'point', x: bestJunction.point.x, y: bestJunction.point.y, junction: true },
      point: bestJunction.point,
      snapKind: 'junction',
    }
  }

  const freePt = { x: snapGrid(cursor.x), y: snapGrid(cursor.y) }
  return {
    anchor: { kind: 'point', x: freePt.x, y: freePt.y },
    point: freePt,
    snapKind: 'free',
  }
}

export function resolveEdgePolyline<T extends { family?: string }>(
  edge: Edge,
  rectMap: Map<string, NodeRect>,
): { poly: Waypoint[]; start: ResolvedEndpoint; end: ResolvedEndpoint } {
  const data = (edge.data ?? {}) as {
    sourceAnchor?: WireAnchor
    targetAnchor?: WireAnchor
    waypoints?: Waypoint[]
  }
  const sRect = rectMap.get(edge.source)
  const tRect = rectMap.get(edge.target)
  const inferred =
    sRect && tRect ? inferDefaultSides(sRect, tRect) : { sourceSide: 'right' as AnchorSide, targetSide: 'left' as AnchorSide }
  const sHandle = handleIdToSideAndRatio(edge.sourceHandle)
  const tHandle = handleIdToSideAndRatio(edge.targetHandle)

  const start = resolveWireAnchor(
    data.sourceAnchor,
    edge.source,
    sHandle?.side ?? inferred.sourceSide,
    sHandle?.ratio ?? 0.5,
    rectMap,
  )
  const end = resolveWireAnchor(
    data.targetAnchor,
    edge.target,
    tHandle?.side ?? inferred.targetSide,
    tHandle?.ratio ?? 0.5,
    rectMap,
  )
  const poly = buildOrthogonalPoly(start, end, data.waypoints)
  void (null as unknown as T)
  return { poly, start, end }
}

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Carbon (Medium) | Fecha: 2026-12-15 21:41:30 -05:00
