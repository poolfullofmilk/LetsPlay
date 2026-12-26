export type Corner = readonly [x: number, y: number];

export const traceSoft = (context: CanvasPath, corners: readonly Corner[], reach: number, left = 0, top = 0, size = 1): void => {
    const shareOf = (wide: number, high: number) => Math.min(0.5, reach / (Math.hypot(wide, high) || 1));
    let [x, y] = corners[0];
    const [lastX, lastY] = corners[corners.length - 1];
    const back = shareOf(lastX - x, lastY - y);
    context.moveTo(left + (x + (lastX - x) * back) * size, top + (y + (lastY - y) * back) * size);
    for (let index = 1; index <= corners.length; index++) {
        const [nextX, nextY] = corners[index % corners.length];
        const [wide, high] = [nextX - x, nextY - y];
        const share = shareOf(wide, high);
        context.quadraticCurveTo(left + x * size, top + y * size, left + (x + wide * share) * size, top + (y + high * share) * size);
        if (share < 0.5) context.lineTo(left + (nextX - wide * share) * size, top + (nextY - high * share) * size);
        x = nextX;
        y = nextY;
    }
};

interface Edge {
    from: Corner;
    to: Corner;
    cell: number;
    used?: boolean;
}

const spotKey = ([x, y]: Corner) => Math.round(x) * 4096 + Math.round(y);
const isBent = (one: Edge, other: Edge) => Math.abs((one.to[0] - one.from[0]) * (other.to[1] - other.from[1]) - (one.to[1] - one.from[1]) * (other.to[0] - other.from[0])) > 1;
export const outlinesOf = (cells: readonly (readonly Corner[])[]): Corner[][] => {
    const edges = new Map<number, Edge>();
    cells.forEach((corners, cell) =>
        corners.forEach((from, index) => {
            const to = corners[(index + 1) % corners.length];
            const [start, end] = [spotKey(from), spotKey(to)];
            if (!edges.delete(end * 2 ** 24 + start)) edges.set(start * 2 ** 24 + end, { from, to, cell });
        }),
    );
    const leaving = Map.groupBy(edges.values(), (edge) => spotKey(edge.from));
    const loops: Corner[][] = [];
    for (const first of edges.values()) {
        if (first.used) continue;
        const loop: Corner[] = [];
        let edge: Edge | undefined = first;
        let before: Edge | null = null;
        while (edge) {
            edge.used = true;
            if (!before || isBent(before, edge)) loop.push(edge.from);
            before = edge;
            const next: Edge[] = (leaving.get(spotKey(edge.to)) ?? []).filter((other) => !other.used);
            edge = next.find((other) => other.cell === before!.cell) ?? next[0];
        }
        if (!isBent(before!, first)) loop.shift();
        loops.push(loop);
    }
    return loops;
};

export const evened = (corners: readonly Corner[], step: number): Corner[] => {
    const spots = corners.flatMap(([x, y], index) => {
        const [endX, endY] = corners[(index + 1) % corners.length];
        const count = Math.round(Math.hypot(endX - x, endY - y) / step);
        return Array.from({ length: count }, (_, along): Corner => [x + ((endX - x) * along) / count, y + ((endY - y) * along) / count]);
    });
    return spots.map((_, index) => {
        const near = [-2, -1, 0, 1, 2].map((away) => spots[(index + away + spots.length) % spots.length]);
        return [near.reduce((sum, [x]) => sum + x, 0) / 5, near.reduce((sum, [, y]) => sum + y, 0) / 5];
    });
};
