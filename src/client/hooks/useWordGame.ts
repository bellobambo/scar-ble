import { useState, useEffect, useCallback } from 'react';
import { GameInitResponse, SubmitWordResponse, GameEndResponse, Position } from '../../shared/types/api';

type GameState = 'loading' | 'playing' | 'ended';

export const useWordGame = () => {
  const [gameState, setGameState] = useState<GameState>('loading');
  const [grid, setGrid] = useState<string[][]>([]);
  const [selectedPositions, setSelectedPositions] = useState<Position[]>([]);
  const [currentWord, setCurrentWord] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState('');
  const [dailyDate, setDailyDate] = useState('');

  // Initialize game
  const initGame = useCallback(async () => {
    try {
      const response = await fetch('/api/game-init');
      const data: GameInitResponse = await response.json();
      
      setGrid(data.grid);
      setScore(data.userScore);
      setUsername(data.username);
      setDailyDate(data.dailyDate);
      setTimeLeft(data.timeLimit);
      setGameState('playing');
    } catch (error) {
      console.error('Failed to initialize game:', error);
      setMessage('Failed to load game');
    }
  }, []);

  // Timer effect
  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      const timer = setTimeout(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && gameState === 'playing') {
      endGame();
    }
  }, [timeLeft, gameState]);

  // Initialize on mount
  useEffect(() => {
    initGame();
  }, [initGame]);

  const selectLetter = useCallback((row: number, col: number) => {
    if (gameState !== 'playing') return;

    const position = { row, col };
    
    // Check if position is already selected
    const existingIndex = selectedPositions.findIndex(p => p.row === row && p.col === col);
    
    if (existingIndex !== -1) {
      // If it's the last selected position, remove it (backtrack)
      if (existingIndex === selectedPositions.length - 1) {
        const newPositions = selectedPositions.slice(0, -1);
        setSelectedPositions(newPositions);
        setCurrentWord(newPositions.map(p => grid[p.row]?.[p.col] || '').join(''));
      }
      return;
    }

    // Check if position is adjacent to the last selected position
    if (selectedPositions.length > 0) {
      const lastPos = selectedPositions[selectedPositions.length - 1];
      if (lastPos) {
        const rowDiff = Math.abs(row - lastPos.row);
        const colDiff = Math.abs(col - lastPos.col);
        
        if (rowDiff > 1 || colDiff > 1) {
          return; // Not adjacent
        }
      }
    }

    const newPositions = [...selectedPositions, position];
    setSelectedPositions(newPositions);
    setCurrentWord(newPositions.map(p => grid[p.row]?.[p.col] || '').join(''));
  }, [gameState, selectedPositions, grid]);

  const clearSelection = useCallback(() => {
    setSelectedPositions([]);
    setCurrentWord('');
  }, []);

  const submitWord = useCallback(async () => {
    if (currentWord.length < 3 || selectedPositions.length === 0) {
      setMessage('Word must be at least 3 letters');
      return;
    }

    try {
      const response = await fetch('/api/submit-word', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          word: currentWord,
          positions: selectedPositions
        })
      });

      const data: SubmitWordResponse = await response.json();
      
      if (data.valid) {
        setScore(data.totalScore);
        setMessage(data.message || `+${data.points} points!`);
      } else {
        setMessage(data.message || 'Invalid word');
      }
      
      clearSelection();
      
      // Clear message after 2 seconds
      setTimeout(() => setMessage(''), 2000);
    } catch (error) {
      console.error('Failed to submit word:', error);
      setMessage('Failed to submit word');
    }
  }, [currentWord, selectedPositions, clearSelection]);

  const endGame = useCallback(async () => {
    setGameState('ended');
    try {
      const response = await fetch('/api/game-end', { method: 'POST' });
      const data: GameEndResponse = await response.json();
      setScore(data.finalScore);
    } catch (error) {
      console.error('Failed to end game:', error);
    }
  }, []);

  const isPositionSelected = useCallback((row: number, col: number) => {
    return selectedPositions.some(p => p.row === row && p.col === col);
  }, [selectedPositions]);

  const getPositionIndex = useCallback((row: number, col: number) => {
    return selectedPositions.findIndex(p => p.row === row && p.col === col);
  }, [selectedPositions]);

  return {
    gameState,
    grid,
    selectedPositions,
    currentWord,
    score,
    timeLeft,
    username,
    message,
    dailyDate,
    selectLetter,
    clearSelection,
    submitWord,
    endGame,
    isPositionSelected,
    getPositionIndex
  };
};
