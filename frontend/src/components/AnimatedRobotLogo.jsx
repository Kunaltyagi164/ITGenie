import React from 'react';
import { motion } from 'framer-motion';

export default function AnimatedRobotLogo({ size = 40, className = '' }) {
  return (
    <motion.div
      className={`relative ${className}`}
      style={{ width: size, height: size }}
      animate={{ 
        rotate: [0, 0, 0, 0, 0],
      }}
      transition={{ 
        duration: 3,
        repeat: Infinity,
        repeatType: "reverse"
      }}
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Robot Head Background */}
        <motion.rect
          x="20"
          y="25"
          width="60"
          height="50"
          rx="10"
          fill="url(#robotGradient)"
          animate={{ 
            scale: [1, 1.02, 1],
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
            repeatType: "reverse"
          }}
        />
        
        {/* Robot Antenna */}
        <motion.g
          animate={{ 
            rotate: [-5, 5, -5],
            originX: "50%",
            originY: "100%"
          }}
          transition={{ 
            duration: 1.5,
            repeat: Infinity,
            repeatType: "reverse"
          }}
        >
          <rect x="47" y="10" width="6" height="18" rx="3" fill="#6366f1" />
          <motion.circle
            cx="50"
            cy="8"
            r="5"
            fill="#a855f7"
            animate={{ 
              fill: ["#a855f7", "#22c55e", "#f59e0b", "#a855f7"],
              scale: [1, 1.2, 1]
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
            }}
          />
        </motion.g>
        
        {/* Left Eye */}
        <motion.g>
          <circle cx="35" cy="45" r="10" fill="#1e1b4b" />
          <motion.circle
            cx="35"
            cy="45"
            r="6"
            fill="#22c55e"
            animate={{ 
              fill: ["#22c55e", "#3b82f6", "#22c55e"],
              scale: [1, 0.8, 1]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
            }}
          />
          <motion.circle
            cx="33"
            cy="43"
            r="2"
            fill="#ffffff"
            animate={{ 
              opacity: [0.8, 1, 0.8],
              x: [-1, 1, -1]
            }}
            transition={{ 
              duration: 1.5,
              repeat: Infinity,
            }}
          />
        </motion.g>
        
        {/* Right Eye */}
        <motion.g>
          <circle cx="65" cy="45" r="10" fill="#1e1b4b" />
          <motion.circle
            cx="65"
            cy="45"
            r="6"
            fill="#22c55e"
            animate={{ 
              fill: ["#22c55e", "#3b82f6", "#22c55e"],
              scale: [1, 0.8, 1]
            }}
            transition={{ 
              duration: 3,
              repeat: Infinity,
            }}
          />
          <motion.circle
            cx="63"
            cy="43"
            r="2"
            fill="#ffffff"
            animate={{ 
              opacity: [0.8, 1, 0.8],
              x: [1, -1, 1]
            }}
            transition={{ 
              duration: 1.5,
              repeat: Infinity,
            }}
          />
        </motion.g>
        
        {/* Mouth - Animated speaking */}
        <motion.rect
          x="35"
          y="58"
          width="30"
          height="8"
          rx="3"
          fill="#1e1b4b"
          animate={{ 
            width: [30, 25, 30],
            height: [8, 5, 8]
          }}
          transition={{ 
            duration: 0.8,
            repeat: Infinity,
          }}
        />
        
        {/* Mouth glow */}
        <motion.rect
          x="37"
          y="60"
          width="26"
          height="4"
          rx="2"
          fill="#6366f1"
          animate={{ 
            width: [26, 21, 26],
            height: [4, 2, 4],
            opacity: [0.8, 0.4, 0.8]
          }}
          transition={{ 
            duration: 0.8,
            repeat: Infinity,
          }}
        />
        
        {/* Left Ear */}
        <motion.rect
          x="10"
          y="40"
          width="12"
          height="20"
          rx="4"
          fill="#4f46e5"
          animate={{ 
            x: [10, 8, 10],
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
          }}
        />
        
        {/* Right Ear */}
        <motion.rect
          x="78"
          y="40"
          width="12"
          height="20"
          rx="4"
          fill="#4f46e5"
          animate={{ 
            x: [78, 80, 78],
          }}
          transition={{ 
            duration: 2,
            repeat: Infinity,
          }}
        />
        
        {/* Neck */}
        <rect x="40" y="75" width="20" height="10" fill="#6366f1" />
        
        {/* Chest indicator */}
        <motion.rect
          x="42"
          y="85"
          width="16"
          height="8"
          rx="2"
          fill="#1e1b4b"
        />
        <motion.rect
          x="44"
          y="87"
          width="12"
          height="4"
          rx="1"
          fill="#22c55e"
          animate={{ 
            opacity: [1, 0.3, 1],
            fill: ["#22c55e", "#3b82f6", "#22c55e"]
          }}
          transition={{ 
            duration: 1.5,
            repeat: Infinity,
          }}
        />
        
        {/* Gradient definitions */}
        <defs>
          <linearGradient id="robotGradient" x1="20" y1="25" x2="80" y2="75" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366f1" />
            <stop offset="1" stopColor="#4f46e5" />
          </linearGradient>
        </defs>
      </svg>
      
      {/* Glow effect */}
      <motion.div
        className="absolute inset-0 rounded-full bg-indigo-500/20 blur-md -z-10"
        animate={{ 
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3]
        }}
        transition={{ 
          duration: 2,
          repeat: Infinity,
        }}
      />
    </motion.div>
  );
}
