import { PLAYER_SHAPES, PLAYER_STONE_STYLES } from '../utils/constants';

const Cell = ({ row, col, value, isValidMove, isLastMove, isAnimating, showIcons, onClick, barrierFreeMode, animationSpeed, isOutside, previewColor, setup, onHover, onPress }) => {
    const getStoneStyle = (color) => {
        return barrierFreeMode ? PLAYER_STONE_STYLES.barrierFree[color] : PLAYER_STONE_STYLES.normal[color];
    };

    const style = value && value !== 'X' ? getStoneStyle(value) : {};
    const transitionDuration = animationSpeed === 'fast' ? 'duration-200' : 'duration-500';

    // 縁の欠けたマスは何も描かず、盤の形そのものを見せる
    if (isOutside) return <div className="aspect-square" />;

    return (
        <div
            onClick={() => onClick(row, col)}
            onPointerEnter={(e) => onHover(e.pointerType)}
            onPointerDown={(e) => onPress(e.pointerType)}
            className={`
        aspect-square rounded-lg relative cursor-pointer transition-all duration-200
        ${value === 'X' ? 'fixed-cell shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]' : 'bg-slate-800/80 border-2 border-slate-600/50 backdrop-blur-sm shadow-inner'}
        ${isValidMove ? 'hover:bg-slate-700/80 hover:border-yellow-400 box-content' : ''}
        ${isLastMove ? 'ring-2 ring-yellow-400 ring-offset-2 ring-offset-slate-800' : ''}
      `}
        >
            {isValidMove && !previewColor && !setup && (
                <div className="absolute inset-0 flex items-center justify-center animate-pulse">
                    <div className="w-2/5 max-w-[1.25rem] aspect-square rounded-full bg-yellow-400/50 shadow-[0_0_15px_rgba(250,204,21,0.5)]"></div>
                </div>
            )}

            {setup && (
                <div className={`absolute inset-[12%] rounded-full border-2 border-dashed flex items-center justify-center font-black text-xs pointer-events-none
                    ${setup.isNew ? 'border-cyan-300 text-cyan-200 bg-cyan-400/20' : 'border-slate-500 text-slate-400'}`}
                >
                    +{setup.gain}
                </div>
            )}

            {value && value !== 'X' && (
                <div
                    className={`
            absolute inset-1 transition-all ${transitionDuration}
            ${previewColor ? 'opacity-30' : ''}
            ${style.shapeClass}
            ${isAnimating ? 'flip-animation' : ''}
          `}
                    style={{
                        background: style.background,
                        boxShadow: style.boxShadow,
                        filter: style.filter || 'none'
                    }}
                >
                    {showIcons && (
                        <div className="stone-icon text-lg">
                            {PLAYER_SHAPES[value]}
                        </div>
                    )}
                </div>
            )}

            {previewColor && (
                <div
                    className={`absolute ${value ? 'inset-[18%]' : 'inset-1 opacity-60'} ${getStoneStyle(previewColor).shapeClass} animate-pulse pointer-events-none`}
                    style={{ background: getStoneStyle(previewColor).background }}
                >
                    {showIcons && (
                        <div className="stone-icon text-xs">
                            {PLAYER_SHAPES[previewColor]}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Cell;
