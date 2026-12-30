// aiLogic.js - Jatsuna AI Core (Decoupled version)
// Last Updated: Wed Dec 30 13:46:13 JST 2026
// Version: 7.3.0
import { getValidMoves, makeMoveSimulation, calculateScores } from './gameRules.js';
import { getRolloutMove } from './rolloutAI.js';

// 1手ごとに試し打ちする回数の合計
const HARD_TRIALS = 200;
const SUPERHARD_TRIALS = 4000;

// 🔥 Ultimate最凶結託モードの評価関数
const evaluateBoardCollusion = (board, aiColor, playerColor, config) => {
    const { players } = config;
    const scores = calculateScores(board);
    const playerScore = scores[playerColor];
    const aiColors = players.filter(p => p !== playerColor);
    const aiTotalScore = aiColors.reduce((sum, c) => sum + scores[c], 0);
    const aiPartnerScore = scores[aiColors.find(c => c !== aiColor)];

    let evaluation = aiTotalScore - (playerScore * 4);
    const playerMoves = getValidMoves(board, playerColor, config);
    evaluation -= playerMoves.length * 8;
    evaluation += aiPartnerScore * 0.7;

    const boardSize = board.length;
    for (let r = 0; r < boardSize; r++) {
        for (let c = 0; c < boardSize; c++) {
            const isCorner = config.isCorner(r, c);
            const isEdge = config.isEdge(r, c);

            if (board[r][c] === playerColor) {
                if (isCorner) evaluation -= 100;
                else if (isEdge) evaluation -= 50;
                else evaluation -= 5;
            } else if (aiColors.includes(board[r][c])) {
                if (isCorner) evaluation += 80;
                else if (isEdge) evaluation += 40;
            }
        }
    }

    const aiMoves = getValidMoves(board, aiColor, config);
    for (const move of aiMoves) {
        const playerCaptures = move.captures.filter(([, , col]) => col === playerColor).length;
        evaluation += playerCaptures * 15;
    }

    return evaluation;
};

// 🔥 Ultimate最凶結託モードのミニマックス（深度4）
const minimaxCollusion = (board, depth, turnPlayer, aiColor, playerColor, alpha, beta, config) => {
    const { players } = config;
    if (depth === 0) {
        return { score: evaluateBoardCollusion(board, aiColor, playerColor, config) };
    }

    const moves = getValidMoves(board, turnPlayer, config);
    if (moves.length === 0) {
        return { score: evaluateBoardCollusion(board, aiColor, playerColor, config) };
    }

    let bestMove = moves[0];

    if (turnPlayer !== playerColor) {
        let maxEval = -Infinity;
        const sortedMoves = moves.sort((a, b) => {
            const aPlayerCaptures = a.captures.filter(([, , col]) => col === playerColor).length;
            const bPlayerCaptures = b.captures.filter(([, , col]) => col === playerColor).length;
            return bPlayerCaptures - aPlayerCaptures;
        });

        for (const move of sortedMoves.slice(0, 10)) {
            const newBoard = makeMoveSimulation(board, move.row, move.col, turnPlayer, move.captures, config);
            const nextPlayer = players[(players.indexOf(turnPlayer) + 1) % 3];
            const { score } = minimaxCollusion(newBoard, depth - 1, nextPlayer, aiColor, playerColor, alpha, beta, config);

            if (score > maxEval) {
                maxEval = score;
                bestMove = move;
            }
            alpha = Math.max(alpha, score);
            if (beta <= alpha) break;
        }
        return { score: maxEval, move: bestMove };

    } else {
        let minEval = Infinity;
        for (const move of orderMoves(moves, config).slice(0, 10)) {
            const newBoard = makeMoveSimulation(board, move.row, move.col, turnPlayer, move.captures, config);
            const nextPlayer = players[(players.indexOf(turnPlayer) + 1) % 3];
            const { score } = minimaxCollusion(newBoard, depth - 1, nextPlayer, aiColor, playerColor, alpha, beta, config);

            if (score < minEval) {
                minEval = score;
                bestMove = move;
            }
            beta = Math.min(beta, score);
            if (beta <= alpha) break;
        }
        return { score: minEval, move: bestMove };
    }
};

// 探索幅を絞る前に有望な手を先頭へ並べる（並べないと盤の上の方の手しか読まない）
const orderMoves = (moves, config) => {
    const value = (m) => config.weights[m.row][m.col] + m.captures.length * 5;
    return [...moves].sort((a, b) => value(b) - value(a));
};

export const getAIMoveLogic = (currentBoard, color, difficulty, playerTurnPosition, config) => {
    const { players } = config;
    const moves = getValidMoves(currentBoard, color, config);
    if (moves.length === 0) return null;

    // Easy: 接待モード（わざと弱い手を選ぶ）
    if (difficulty === 'easy') {
        // 獲得数が最小で、かつ角を避ける手を探す
        const sortedMoves = moves.sort((a, b) => {
            const isACorner = config.isCorner(a.row, a.col);
            const isBCorner = config.isCorner(b.row, b.col);
            if (isACorner && !isBCorner) return 1;
            if (!isACorner && isBCorner) return -1;
            return a.captures.length - b.captures.length;
        });
        // 80%の確率で最弱の手、20%でランダム（人間味）
        return Math.random() < 0.8 ? sortedMoves[0] : moves[Math.floor(Math.random() * moves.length)];
    }

    // Medium: 獲得数重視（現行のスタンダード）
    if (difficulty === 'medium') {
        let bestMove = moves[0], bestScore = -1;
        for (const move of moves) {
            let score = move.captures.length;
            const isCorner = config.isCorner(move.row, move.col);
            if (isCorner) score += 10;
            score += Math.random() * 0.5;
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        return bestMove;
    }

    // Hard: 試し打ち（少なめ）
    if (difficulty === 'hard') {
        return getRolloutMove(currentBoard, color, moves, HARD_TRIALS, config);
    }

    // SuperHard: 試し打ち（多め）
    if (difficulty === 'superhard') {
        return getRolloutMove(currentBoard, color, moves, SUPERHARD_TRIALS, config);
    }

    // Collusion: 最凶結託モード（深度4）
    if (difficulty === 'collusion') {
        const playerColor = players[playerTurnPosition];
        const depth = 4;
        const { move } = minimaxCollusion(currentBoard, depth, color, color, playerColor, -Infinity, Infinity, config);
        return move;
    }

    return moves[Math.floor(Math.random() * moves.length)];
};
