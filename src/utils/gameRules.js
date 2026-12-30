// gameRules.js - Jatsuna Core Logic (Decoupled version)
// Last Updated: Wed Dec 30 22:56:35 JST 2026
// Version: 7.4.0


export const createInitialBoard = (config) => {
    const board = config.rows.map(row => [...row].map(cell => cell === '#' ? 'X' : null));
    config.start.forEach(([r, c], i) => { board[r][c] = config.players[i]; });
    return board;
};

export const isValidPosition = (r, c, boardSize) => r >= 0 && r < boardSize && c >= 0 && c < boardSize;

export const getCapturesInDirection = (board, row, col, color, dr, dc, boardSize) => {
    const captures = [];
    let r = row + dr, c = col + dc;
    while (isValidPosition(r, c, boardSize) && board[r][c] !== null && board[r][c] !== color && board[r][c] !== 'X') {
        captures.push([r, c, board[r][c]]);
        r += dr;
        c += dc;
    }
    if (isValidPosition(r, c, boardSize) && board[r][c] === color && captures.length > 0) return captures;
    return [];
};

export const getAllCaptures = (board, row, col, color, config) => {
    const { directions, boardSize } = config;
    if (board[row][col] !== null) return [];
    let allCaptures = [];
    for (const [dr, dc] of directions) {
        allCaptures = allCaptures.concat(getCapturesInDirection(board, row, col, color, dr, dc, boardSize));
    }
    return allCaptures;
};

export const getValidMoves = (board, color, config) => {
    const { boardSize } = config;
    const movesWithCaptures = [], movesWithoutCaptures = [];
    for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize; col++) {
            if (board[row][col] === null) {
                const captures = getAllCaptures(board, row, col, color, config);
                if (captures.length > 0) movesWithCaptures.push({ row, col, captures });
                else movesWithoutCaptures.push({ row, col, captures: [] });
            }
        }
    }
    if (movesWithCaptures.length === 0) return movesWithoutCaptures;
    if (movesWithCaptures.length > 1) return movesWithCaptures;
    // 挟める場所が1か所だけなら、自分の石の隣に置くこともできる
    return movesWithCaptures.concat(movesWithoutCaptures.filter(({ row, col }) =>
        config.directions.some(([dr, dc]) => board[row + dr]?.[col + dc] === color)
    ));
};

// 自分の石が増えるマスと、その数。Map のキーは `行-列`
export const getGainCells = (board, color, config) => {
    const gains = new Map();
    board.forEach((cells, row) => cells.forEach((cell, col) => {
        if (cell !== null) return;
        const gain = getAllCaptures(board, row, col, color, config)
            .filter(([, , captured]) => config.colorTransform[color][captured] === color).length;
        if (gain > 0) gains.set(`${row}-${col}`, gain);
    }));
    return gains;
};

export const makeMoveSimulation = (board, row, col, color, captures, config) => {
    const { colorTransform } = config;
    const newBoard = board.map(row => [...row]);
    newBoard[row][col] = color;
    for (const [r, c, capturedColor] of captures) {
        newBoard[r][c] = colorTransform[color][capturedColor];
    }
    return newBoard;
};

export const calculateScores = (board) => {
    const boardSize = board.length;
    const newScores = { O: 0, C: 0, P: 0 };
    for (let row = 0; row < boardSize; row++) {
        for (let col = 0; col < boardSize; col++) {
            if (board[row][col] && board[row][col] !== 'X') newScores[board[row][col]]++;
        }
    }
    return newScores;
};
