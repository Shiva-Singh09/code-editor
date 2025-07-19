"use client";

import React, { useState, useEffect } from "react";

export default function Preloader() {
  const [progress, setProgress] = useState(0);

  // Simulate progress from 0 to 100 in ~1.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((oldProgress) => {
        if (oldProgress >= 100) {
          clearInterval(interval);
          return 100;
        }
        return oldProgress + 1; // increase progress by 1% every 15ms
      });
    }, 15);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="preloader fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-green-400 font-mono px-4">
      <div className="circle-wrapper relative w-40 h-40 flex items-center justify-center">
        {/* Gradient Rotating Spinner */}
        <div className="absolute w-full h-full animate-spin-slow z-20">
          <svg className="w-full h-full" viewBox="0 0 100 100">
            <defs>
              <linearGradient id="spinner-gradient" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D4F0CF" />
                <stop offset="50%" stopColor="#80F571" />
                <stop offset="100%" stopColor="#1EFF00" />
              </linearGradient>
            </defs>
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="url(#spinner-gradient)"
              strokeWidth="6"
              strokeDasharray="90 285"
              strokeLinecap="round"
            />
          </svg>
        </div>

        {/* Glowing outer circle */}
        <div className="absolute w-full h-full rounded-full border-4 border-green-400 opacity-20 blur-2xl z-10"></div>

        {/* Center icon */}
        <div className="z-30 text-5xl font-extrabold text-green-400 glow-text">
          {"</>"}
        </div>
      </div>

      {/* Typing effect */}
      <div className="typing-text mt-6 text-xl md:text-2xl overflow-hidden whitespace-nowrap border-r-2 border-green-400">
        <span className="typewriter">Loading CodeCraft</span>
      </div>

      {/* Status Bar */}
      <div className="status-bar-container mt-4 w-64 md:w-96 h-4 bg-gray-800 rounded overflow-hidden shadow-md">
        <div
          className="status-bar-fill h-full bg-gradient-to-r from-green-400 via-green-500 to-green-600 transition-all duration-150 ease-linear rounded"
          style={{ width: `${progress}%` }}
        />
      </div>

      <style jsx>{`
        .glow-text {
          text-shadow: 0 0 8px #4ade80, 0 0 16px #4ade80;
        }

        .typing-text {
          width: 0ch;
          animation: typing 1s steps(17) 0s infinite alternate,
            blink-caret 0.4s step-end infinite;
        }

        .typewriter {
          display: inline-block;
          white-space: nowrap;
        }

        @keyframes typing {
          0% {
            width: 0ch;
          }
          100% {
            width: 17ch;
          }
        }

        @keyframes blink-caret {
          0%,
          100% {
            border-color: transparent;
          }
          50% {
            border-color: #4ade80;
          }
        }

        @keyframes spin-slow {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        .animate-spin-slow {
          animation: spin-slow 2s linear infinite;
        }

        .status-bar-container {
          box-shadow: 0 0 10px #22c55e;
        }

        @media (max-width: 640px) {
          .circle-wrapper {
            width: 120px;
            height: 120px;
          }
          .glow-text {
            font-size: 2.5rem;
          }
          .typing-text {
            font-size: 1.2rem;
          }
          .status-bar-container {
            width: 90vw;
          }
        }
      `}</style>
    </div>
  );
}
