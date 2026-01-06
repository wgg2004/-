import React, { useState } from 'react';
import HeartCanvas from './components/HeartCanvas';
import LoveLetterGenerator from './components/LoveLetterGenerator';
import Background from './components/Background';
import { AppState } from './types';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.INTRO);

  const handleHeartClick = () => {
    setAppState(AppState.GENERATOR);
  };

  const handleBack = () => {
    setAppState(AppState.INTRO);
  };

  return (
    <div className="relative w-full h-screen bg-[#0f0505] text-white overflow-hidden">
      <Background />

      <main className="relative z-10 w-full h-full">
        {/* State: Intro - Show Big Particle Heart */}
        <div 
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            appState === AppState.INTRO ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none'
          }`}
        >
          <HeartCanvas onClick={handleHeartClick} />
          
          <div className="absolute bottom-10 w-full text-center pointer-events-none">
             <h1 className="text-3xl md:text-5xl font-script text-pink-200/80 tracking-widest drop-shadow-[0_0_10px_rgba(236,72,153,0.5)]">
               Love is in the Air
             </h1>
          </div>
        </div>

        {/* State: Generator - Show Form */}
        {appState === AppState.GENERATOR && (
          <LoveLetterGenerator onBack={handleBack} />
        )}
      </main>
    </div>
  );
};

export default App;