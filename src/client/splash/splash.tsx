import '../index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-6 bg-black text-white p-4">
      {/* Game Title */}
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-2 tracking-wide">SCAR-BLE</h1>
        <div className="text-lg text-gray-300 mb-1">Daily Word Grid</div>
        <div className="text-sm text-gray-400">{today}</div>
      </div>

      {/* Sample Grid Preview */}
      <div className="grid grid-cols-4 gap-1 mb-4">
        {['S', 'C', 'A', 'R', 'B', 'L', 'E', 'T', 'I', 'M', 'E', 'D', 'W', 'O', 'R', 'D'].map((letter, i) => (
          <div 
            key={i} 
            className="w-8 h-8 border border-white flex items-center justify-center text-sm font-bold"
          >
            {letter}
          </div>
        ))}
      </div>

      {/* Game Description */}
      <div className="text-center max-w-sm space-y-2">
        <p className="text-sm text-gray-300">
          Find words by connecting adjacent letters
        </p>
        <p className="text-sm text-gray-300">
          Everyone gets the same grid each day
        </p>
        <p className="text-sm text-gray-400">
          Hey {context.username ?? 'player'} - ready to play?
        </p>
      </div>

      {/* Play Button */}
      <div className="flex items-center justify-center mt-4">
        <button
          className="flex items-center justify-center bg-white text-black font-bold px-8 py-4 text-lg rounded cursor-pointer transition-colors hover:bg-gray-200"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
        >
          ▶ PLAY TODAY'S GRID
        </button>
      </div>

      {/* Footer hint */}
      <div className="text-xs text-gray-500 text-center mt-4">
        Tap to open full screen • Share your score in the comments
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
