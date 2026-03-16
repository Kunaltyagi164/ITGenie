import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bot, GripVertical } from 'lucide-react';

export default function DraggableVoiceButton({ onClick }) {
  const [position, setPosition] = useState(() => {
    const saved = localStorage.getItem('itgenie_voice_btn_position');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { x: 0, y: 0 };
      }
    }
    return { x: 0, y: 0 };
  });

  const [isDragging, setIsDragging] = useState(false);

  const handleDragEnd = (event, info) => {
    const newPosition = {
      x: position.x + info.offset.x,
      y: position.y + info.offset.y
    };
    
    // Constrain to viewport
    const buttonSize = 56;
    const padding = 16;
    const maxX = window.innerWidth - buttonSize - padding;
    const maxY = window.innerHeight - buttonSize - padding - 100; // Account for input area
    const minX = -window.innerWidth + buttonSize + padding + 100;
    const minY = -window.innerHeight + buttonSize + padding + 200;
    
    newPosition.x = Math.max(minX, Math.min(maxX - window.innerWidth + 100, newPosition.x));
    newPosition.y = Math.max(minY, Math.min(maxY - window.innerHeight + 200, newPosition.y));
    
    setPosition(newPosition);
    localStorage.setItem('itgenie_voice_btn_position', JSON.stringify(newPosition));
    setIsDragging(false);
  };

  const handleClick = () => {
    if (!isDragging) {
      onClick();
    }
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      dragElastic={0.1}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={handleDragEnd}
      initial={{ x: position.x, y: position.y }}
      animate={{ x: position.x, y: position.y }}
      className="fixed bottom-24 right-6 z-40 cursor-grab active:cursor-grabbing"
      style={{ touchAction: 'none' }}
      data-testid="draggable-voice-btn-container"
    >
      <motion.button
        onClick={handleClick}
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg flex items-center justify-center group"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
        data-testid="floating-voice-btn"
      >
        {/* Pulse animation ring */}
        <span className="absolute inset-0 rounded-full bg-indigo-500 animate-ping opacity-25" />
        
        {/* Bot icon */}
        <Bot className="w-7 h-7 relative z-10" />
        
        {/* Online indicator */}
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white" />
        
        {/* Drag hint - shows on hover */}
        <div className="absolute -left-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
          <GripVertical className="w-4 h-4 text-slate-400" />
        </div>
      </motion.button>
      
      {/* Tooltip */}
      <div className="absolute right-full mr-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white text-xs px-3 py-1.5 rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        Voice Assistant (drag to move)
      </div>
    </motion.div>
  );
}
