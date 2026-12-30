export const PLAYERS = ['O', 'C', 'P'];

export const PLAYER_NAMES = {
    'O': 'オーブ',
    'C': 'ジェム',
    'P': 'ステラ'
};

// 名前の下に添える三すくみの生き物
export const PLAYER_CREATURES = {
    'O': '蛇',
    'C': '蛞蝓',
    'P': '蛙'
};

export const PLAYER_SHAPES = {
    'O': '●',
    'C': '◆',
    'P': '★'
};

// 三すくみ(Snake-Slug-Frog)の変転ルール
// 自分の色 (Key1) が相手の色 (Key2) を挟んだ時の変化
// 蛇(O)は蛙(P)を喰らい(O)、蛞蝓(C)を蛙(P)へ追いつめる
// 蛞蝓(C)は蛇(O)を溶かし(C)、蛙(P)を蛇(O)へ追いつめる
// 蛙(P)は蛞蝓(C)を呑み(P)、蛇(O)を蛞蝓(C)へ追いつめる
export const COLOR_TRANSFORM = {
    'O': { 'P': 'O', 'C': 'P' }, // 蛇(O): 蛙(P)を喰らう, 蛞蝓(C)を追いつめる
    'C': { 'O': 'C', 'P': 'O' }, // 蛞蝓(C): 蛇(O)を溶かす, 蛙(P)を追いつめる
    'P': { 'C': 'P', 'O': 'C' }  // 蛙(P): 蛞蝓(C)を呑む, 蛇(O)を追いつめる
};

export const DIRECTIONS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

// '#' は石を置けないマス。start は O, C, P の順の [行, 列]（0始まり）。
// 盤の形と初期配置は、自動対局で手番ごとの勝率が揃うように選んでいる。
export const BOARDS = [
    {
        id: 'jagged',
        name: 'ギザギザ',
        description: '縁が入り組んだ9×9。狙える場所が多く、形勢が何度も入れ替わる。1人19手。',
        rows: [
            '#.#.#.#.#',
            '.........',
            '#.#...#.#',
            '.........',
            '#...#...#',
            '.........',
            '#.#...#.#',
            '.........',
            '#.#.#.#.#'
        ],
        start: [[7, 0], [4, 6], [4, 3]]
    },
    {
        id: 'classic',
        name: '七路',
        description: '中央に聖域がある7×7。1人15手。',
        rows: [
            '.......',
            '.......',
            '.......',
            '...#...',
            '.......',
            '.......',
            '.......'
        ],
        start: [[3, 0], [4, 1], [1, 0]],
        // 位置の重み（7×7用の調整値）
        weights: [
            [120, -20, 20, 5, 20, -20, 120],
            [-20, -40, -5, -5, -5, -40, -20],
            [20, -5, 15, 3, 15, -5, 20],
            [5, -5, 3, 0, 3, -5, 5],
            [20, -5, 15, 3, 15, -5, 20],
            [-20, -40, -5, -5, -5, -40, -20],
            [120, -20, 20, 5, 20, -20, 120]
        ]
    }
];

// 縦・横・斜めの4軸のうち、片側が壁か盤外で塞がれている軸の数。4なら二度とひっくり返されない。
const countBlockedAxes = (rows, r, c) => [[0, 1], [1, 0], [1, 1], [1, -1]].filter(([dr, dc]) =>
    [1, -1].some(sign => {
        const cell = rows[r + dr * sign]?.[c + dc * sign];
        return cell === undefined || cell === '#';
    })
).length;

const deriveWeights = (rows) => {
    const blocked = rows.map((row, r) => [...row].map((cell, c) => cell === '#' ? -1 : countBlockedAxes(rows, r, c)));
    return blocked.map((row, r) => row.map((axes, c) => {
        if (axes < 0) return 0;
        if (axes === 4) return 120;
        const givesSafeCell = DIRECTIONS.some(([dr, dc]) => blocked[r + dr]?.[c + dc] === 4);
        if (givesSafeCell) return -20;
        return [0, 5, 15, 30][axes];
    }));
};

const createConfig = (board) => {
    const boardSize = board.rows.length;
    const last = boardSize - 1;
    const weights = board.weights || deriveWeights(board.rows);
    // 7×7は従来どおり「四隅」と「外周」で判定し、他の盤は形から判定する
    const isCorner = board.weights
        ? (r, c) => (r === 0 || r === last) && (c === 0 || c === last)
        : (r, c) => board.rows[r][c] !== '#' && countBlockedAxes(board.rows, r, c) === 4;
    const isEdge = board.weights
        ? (r, c) => r === 0 || r === last || c === 0 || c === last
        : (r, c) => countBlockedAxes(board.rows, r, c) >= 2;
    return {
        ...board,
        boardSize,
        players: PLAYERS,
        colorTransform: COLOR_TRANSFORM,
        directions: DIRECTIONS,
        weights,
        isCorner,
        isEdge
    };
};

const CONFIGS = Object.fromEntries(BOARDS.map(board => [board.id, createConfig(board)]));

export const getConfig = (boardId) => CONFIGS[boardId] || CONFIGS[BOARDS[0].id];

// 石のスタイル定義 (通常とバリアフリー)
export const PLAYER_STONE_STYLES = {
    normal: {
        'O': {
            // Ruby (Red) - 蛇
            background: 'radial-gradient(circle at 30% 30%, #ff5577 0%, #ff0044 35%, #cc0033 70%, #880022 100%)',
            boxShadow: '0 4px 12px rgba(255, 0, 68, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6), inset 0 -2px 6px rgba(0, 0, 0, 0.4)',
            filter: 'drop-shadow(0 0 2px rgba(255, 100, 150, 0.5))',
            shapeClass: 'stone-circle'
        },
        'C': {
            // Sapphire (Blue) - 蛞蝓
            background: 'radial-gradient(circle at 30% 30%, #55aaff 0%, #0077ff 35%, #0055cc 70%, #002266 100%)',
            boxShadow: '0 4px 12px rgba(0, 119, 255, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6), inset 0 -2px 6px rgba(0, 0, 0, 0.4)',
            filter: 'drop-shadow(0 0 2px rgba(100, 200, 255, 0.5))',
            shapeClass: 'stone-diamond'
        },
        'P': {
            // Emerald (Green) - 蛙
            background: 'radial-gradient(circle at 30% 30%, #66ff99 0%, #00cc66 35%, #009944 70%, #004422 100%)',
            boxShadow: '0 4px 12px rgba(0, 204, 102, 0.4), inset 0 2px 4px rgba(255, 255, 255, 0.6), inset 0 -2px 6px rgba(0, 0, 0, 0.4)',
            filter: 'drop-shadow(0 0 2px rgba(150, 255, 200, 0.5))',
            shapeClass: 'stone-star'
        }
    },
    barrierFree: {
        'O': {
            background: 'radial-gradient(circle at 30% 30%, #ffb88c 0%, #ff9f6b 30%, #e67e22 70%, #c56615 100%)', // オレンジ
            boxShadow: '0 4px 8px rgba(230, 126, 34, 0.5), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
            shapeClass: 'stone-circle'
        },
        'C': {
            background: 'radial-gradient(circle at 30% 30%, #8fc9ff 0%, #6bb6ff 30%, #22a7e6 70%, #1a85b8 100%)', // 空色
            boxShadow: '0 4px 8px rgba(34, 167, 230, 0.5), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
            shapeClass: 'stone-diamond'
        },
        'P': {
            background: 'radial-gradient(circle at 30% 30%, #e88cff 0%, #d46bff 30%, #9b22e6 70%, #7a1bb8 100%)', // 紫
            boxShadow: '0 4px 8px rgba(155, 34, 230, 0.5), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
            shapeClass: 'stone-star'
        }
    }
};
