import { useWordGame } from '../hooks/useWordGame';

export const App = () => {
  const {
    gameState,
    grid,
    currentWord,
    score,
    timeLeft,
    username,
    message,
    dailyDate,
    selectLetter,
    clearSelection,
    submitWord,
    isPositionSelected,
    getPositionIndex
  } = useWordGame();

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (gameState === 'loading') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-black text-white">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (gameState === 'ended') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-black text-white p-4">
        <div className="text-center space-y-4 max-w-md">
          <h1 className="text-3xl font-bold">Game Over!</h1>
          <div className="text-xl">Final Score: {score}</div>
          <div className="text-lg text-gray-300">
            Daily Word Grid – {dailyDate}
          </div>
          <div className="text-lg text-gray-300">
            Player: {username}
          </div>
          <div className="mt-8 p-4 border border-white rounded">
            <div className="text-lg font-semibold mb-2">Share your score!</div>
            <div className="text-sm text-gray-300">
              Comment your score and best word below
            </div>
          </div>
          <div className="text-sm text-gray-400 mt-4">
            Come back tomorrow for a new grid!
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 flex flex-col">
      {/* Header */}
      <div className="text-center mb-6">
        <h1 className="text-2xl font-bold mb-2">Daily Word Grid</h1>
        <div className="text-sm text-gray-300 mb-2">{dailyDate}</div>
        <div className="flex justify-between items-center max-w-md mx-auto">
          <div className="text-lg">Score: {score}</div>
          <div className="text-lg">Time: {formatTime(timeLeft)}</div>
        </div>
        <div className="text-sm text-gray-300 mt-1">Player: {username}</div>
      </div>

      {/* Message */}
      {message && (
        <div className="text-center mb-4">
          <div className="inline-block px-4 py-2 bg-blue-600 rounded text-sm">
            {message}
          </div>
        </div>
      )}

      {/* Current Word */}
      <div className="text-center mb-6">
        <div className="text-xl font-mono min-h-[2rem] border-b border-white pb-2">
          {currentWord || 'Select letters to form words'}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 flex items-center justify-center">
        <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto">
          {grid.map((row, rowIndex) =>
            row.map((letter, colIndex) => {
              const isSelected = isPositionSelected(rowIndex, colIndex);
              const selectionIndex = getPositionIndex(rowIndex, colIndex);
              
              return (
                <button
                  key={`${rowIndex}-${colIndex}`}
                  onClick={() => selectLetter(rowIndex, colIndex)}
                  className={`
                    w-16 h-16 text-2xl font-bold border-2 border-white
                    transition-colors duration-200
                    ${isSelected 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-black text-white hover:bg-gray-800'
                    }
                  `}
                >
                  {letter}
                  {isSelected && selectionIndex >= 0 && (
                    <div className="text-xs absolute -top-1 -right-1 bg-blue-400 text-white rounded-full w-5 h-5 flex items-center justify-center">
                      {selectionIndex + 1}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center gap-4 mt-6 pb-4">
        <button
          onClick={clearSelection}
          disabled={currentWord.length === 0}
          className="px-6 py-3 border border-white text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-800 transition-colors"
        >
          Clear
        </button>
        <button
          onClick={submitWord}
          disabled={currentWord.length < 3}
          className="px-6 py-3 bg-white text-black font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-200 transition-colors"
        >
          Submit Word
        </button>
      </div>

      {/* Instructions */}
      <div className="text-center text-xs text-gray-400 mt-2">
        Tap adjacent letters to form words • Minimum 3 letters
      </div>
    </div>
  );
};
