// React import removed associated with unused variable lint warning
import { useRef, useState } from 'react';
import Cell from './Cell';
import { COLOR_TRANSFORM } from '../utils/constants';
import { getGainCells, makeMoveSimulation } from '../utils/gameRules';

const Board = ({ board, validMoves, lastMove, animatingCells, showIcons, onCellClick, isPlayerTurn, barrierFreeMode, animationSpeed, showPreview, showSetup, playerColor, config }) => {
    const [target, setTarget] = useState(null);
    // 直前に押されたのがマウスかタッチ・ペンか
    const pointerType = useRef('mouse');

    // 盤面が変わったら古い予告は捨てる
    const move = showPreview && isPlayerTurn && target?.board === board
        ? validMoves.find(m => m.row === target.row && m.col === target.col)
        : undefined;
    const preview = new Map();
    if (move) {
        preview.set(`${move.row}-${move.col}`, playerColor);
        for (const [r, c, captured] of move.captures) {
            preview.set(`${r}-${c}`, COLOR_TRANSFORM[playerColor][captured]);
        }
    }

    // この手のあと誰も動かなければ、次に自分の石が増えるマス（仕込みの目安）
    const setup = new Map();
    if (move && showSetup) {
        const now = getGainCells(board, playerColor, config);
        const after = makeMoveSimulation(board, move.row, move.col, playerColor, move.captures, config);
        for (const [key, gain] of getGainCells(after, playerColor, config)) {
            setup.set(key, { gain, isNew: gain > (now.get(key) || 0) });
        }
    }

    const handleClick = (row, col) => {
        // タッチとペンは、1回目のタップで予告し、2回目で置く
        const needsSecondTap = showPreview && pointerType.current !== 'mouse'
            && !(move && move.row === row && move.col === col);
        if (needsSecondTap) {
            setTarget({ board, row, col });
            return;
        }
        setTarget(null);
        onCellClick(row, col);
    };

    return (
        <div className={`bg-slate-700 rounded-lg p-4 shadow-2xl transition-opacity duration-300 ${!isPlayerTurn ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="grid gap-1" onMouseLeave={() => setTarget(null)} style={{
                gridTemplateColumns: `repeat(${board.length}, minmax(0, 1fr))`,
                aspectRatio: '1/1'
            }}>
                {board.map((row, r) => (
                    row.map((cell, c) => {
                        const isValidMove = validMoves.some(m => m.row === r && m.col === c);
                        const isLastMove = lastMove?.row === r && lastMove?.col === c;
                        const isAnimating = animatingCells.has(`${r}-${c}`);

                        return (
                            <Cell
                                key={`${r}-${c}`}
                                row={r}
                                col={c}
                                value={cell}
                                isOutside={cell === 'X' && (r === 0 || c === 0 || r === board.length - 1 || c === board.length - 1)}
                                isValidMove={isValidMove}
                                isLastMove={isLastMove}
                                isAnimating={isAnimating}
                                showIcons={showIcons}
                                barrierFreeMode={barrierFreeMode}
                                animationSpeed={animationSpeed}
                                previewColor={preview.get(`${r}-${c}`)}
                                setup={setup.get(`${r}-${c}`)}
                                onHover={(type) => { if (type === 'mouse') setTarget({ board, row: r, col: c }); }}
                                onPress={(type) => { pointerType.current = type; }}
                                onClick={handleClick}
                            />
                        );
                    })
                ))}
            </div>
        </div>
    );
};

export default Board;
