import { useCallback } from 'react';
import { getAIMoveLogic } from '../utils/aiLogic';

export const useAI = (difficulty, playerTurnPosition, config) => {
    const getAIMove = useCallback((currentBoard, color) => {
        return getAIMoveLogic(currentBoard, color, difficulty, playerTurnPosition, config);
    }, [difficulty, playerTurnPosition, config]);

    return { getAIMove };
};
