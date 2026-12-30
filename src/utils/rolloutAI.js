// rolloutAI.js - 終局までの試し打ちで手を選ぶAI（Hard / SuperHard）
// Last Updated: Wed Dec 30 14:14:04 JST 2026
// Version: 7.3.0
// 候補の手ごとに終局まで何度も打ってみて、勝ちが多く点差の良い手を選ぶ。盤の形に依存しない。
// 速度のため、盤は1次元の数値配列（0:空き、1〜3:手番順の勢力）で扱う。

const MARGIN_WEIGHT = 0.01;
const SAFE_CELL_BONUS = 0.02;

const engines = new WeakMap();

const createEngine = (config) => {
    const { boardSize: size, rows, players, directions, colorTransform, isCorner } = config;
    const open = [], rays = [], safe = [];
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
            if (rows[r][c] === '#') continue;
            const k = r * size + c;
            open.push(k);
            safe[k] = isCorner(r, c);
            rays[k] = directions.map(([dr, dc]) => {
                const ray = [];
                for (let y = r + dr, x = c + dc; rows[y]?.[x] !== undefined && rows[y][x] !== '#'; y += dr, x += dc) {
                    ray.push(y * size + x);
                }
                return ray;
            }).filter(ray => ray.length > 1);
        }
    }
    // transform[置いた側][挟まれた側] = 変化後の勢力
    const transform = [null, ...players.map(mine =>
        [0, ...players.map(theirs => players.indexOf(colorTransform[mine][theirs] || theirs) + 1)]
    )];
    const captured = new Int16Array(size * size * 2);

    const findCaptures = (board, k, me) => {
        let n = 0;
        for (const ray of rays[k]) {
            let i = 0;
            while (i < ray.length && board[ray[i]] !== 0 && board[ray[i]] !== me) i++;
            if (i > 0 && i < ray.length && board[ray[i]] === me) {
                for (let j = 0; j < i; j++) captured[n++] = ray[j];
            }
        }
        return n;
    };

    const place = (board, k, me) => {
        const n = findCaptures(board, k, me);
        board[k] = me;
        for (let i = 0; i < n; i++) board[captured[i]] = transform[me][board[captured[i]]];
    };

    // 終局まで打つ。挟める手を優先し、その中に確定石になるマスがあれば選ぶ
    const playOut = (board, turn) => {
        const empties = open.filter(k => !board[k]);
        while (empties.length) {
            const me = (turn % 3) + 1;
            let chosen = -1, fallback = -1, seen = 0;
            for (let i = empties.length - 1; i >= 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [empties[i], empties[j]] = [empties[j], empties[i]];
                if (findCaptures(board, empties[i], me)) {
                    if (chosen < 0) chosen = i;
                    if (safe[empties[i]]) { chosen = i; break; }
                    if (++seen > 4) break;
                } else if (fallback < 0) {
                    fallback = i;
                }
            }
            if (chosen < 0) chosen = fallback;
            const k = empties[chosen];
            empties[chosen] = empties[empties.length - 1];
            empties.pop();
            place(board, k, me);
            turn++;
        }
        const counts = [0, 0, 0, 0];
        for (const k of open) counts[board[k]]++;
        return counts;
    };

    return { open, safe, place, playOut };
};

export const getRolloutMove = (currentBoard, color, moves, budget, config) => {
    if (moves.length === 1) return moves[0];

    let engine = engines.get(config);
    if (!engine) {
        engine = createEngine(config);
        engines.set(config, engine);
    }

    const { players, boardSize: size } = config;
    const me = players.indexOf(color) + 1;
    const rivals = [1, 2, 3].filter(p => p !== me);
    const board = new Uint8Array(size * size);
    for (const k of engine.open) {
        const value = currentBoard[Math.floor(k / size)][k % size];
        board[k] = value ? players.indexOf(value) + 1 : 0;
    }

    const trials = Math.max(4, Math.floor(budget / moves.length));
    let bestMove = moves[0];
    let bestScore = -Infinity;

    for (const move of moves) {
        const k = move.row * size + move.col;
        const after = board.slice();
        engine.place(after, k, me);

        let total = 0;
        for (let i = 0; i < trials; i++) {
            // players[me - 1] の次の手番から打ち始める
            const counts = engine.playOut(after.slice(), me);
            const best = Math.max(...rivals.map(p => counts[p]));
            const win = counts[me] > best ? 1 : counts[me] === best ? 0.5 : 0;
            total += win + MARGIN_WEIGHT * (counts[me] - best);
        }
        const score = total / trials + (engine.safe[k] ? SAFE_CELL_BONUS : 0);
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
};
