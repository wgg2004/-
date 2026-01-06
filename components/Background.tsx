import React from 'react';

const Background: React.FC = () => {
  // Generate random floating hearts
  const floatingHearts = Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    animationDuration: `${Math.random() * 10 + 10}s`,
    animationDelay: `${Math.random() * 10}s`,
    opacity: Math.random() * 0.3 + 0.1,
    size: Math.random() * 20 + 10,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-pink-900/10 to-pink-950/40"></div>
      
      {/* Floating Elements */}
      {floatingHearts.map((heart) => (
        <div
          key={heart.id}
          className="absolute bottom-[-50px] text-pink-500 blur-[1px]"
          style={{
            left: heart.left,
            fontSize: `${heart.size}px`,
            opacity: heart.opacity,
            animation: `float ${heart.animationDuration} linear infinite`,
            animationDelay: heart.animationDelay,
          }}
        >
          ❤
        </div>
      ))}
    </div>
  );
};

export default Background;