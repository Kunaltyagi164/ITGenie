import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, MicOff } from 'lucide-react';
import { Button } from './ui/button';

export default function VoiceOverlay({ isActive, onClose, onMessage, chatbotName }) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (isActive && 'webkitSpeechRecognition' in window) {
      recognitionRef.current = new window.webkitSpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const text = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += text;
          } else {
            interimTranscript += text;
          }
        }

        setTranscript(finalTranscript || interimTranscript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setError('Voice recognition error. Please try again.');
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else if (isActive) {
      setError('Voice recognition is not supported in your browser.');
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [isActive]);

  const toggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
      if (transcript.trim()) {
        onMessage(transcript.trim());
        setTranscript('');
        onClose();
      }
    } else {
      setError('');
      setTranscript('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSend = () => {
    if (transcript.trim()) {
      onMessage(transcript.trim());
      setTranscript('');
      onClose();
    }
  };

  if (!isActive) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xl bg-slate-900/80"
        data-testid="voice-overlay"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative w-full max-w-lg mx-4 text-center"
        >
          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="absolute top-0 right-0 text-white/70 hover:text-white hover:bg-white/10"
            data-testid="close-voice-btn"
          >
            <X className="w-6 h-6" />
          </Button>

          {/* Title */}
          <h2 className="font-display text-2xl font-semibold text-white mb-8">
            {chatbotName} Voice Mode
          </h2>

          {/* Waveform Visualizer */}
          <div className="flex items-center justify-center gap-1 h-24 mb-8">
            {[...Array(9)].map((_, i) => (
              <motion.div
                key={i}
                className={`w-2 rounded-full ${isListening ? 'bg-indigo-400' : 'bg-white/20'}`}
                animate={{
                  height: isListening ? [16, 48, 16] : 16,
                }}
                transition={{
                  duration: 0.5,
                  repeat: isListening ? Infinity : 0,
                  delay: i * 0.1,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </div>

          {/* Transcript */}
          <div className="min-h-[80px] mb-8">
            {error ? (
              <p className="text-red-400">{error}</p>
            ) : transcript ? (
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-xl text-white/90"
              >
                "{transcript}"
              </motion.p>
            ) : isListening ? (
              <p className="text-white/50">Listening...</p>
            ) : (
              <p className="text-white/50">Tap the microphone to start speaking</p>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-4">
            <Button
              onClick={toggleListening}
              className={`w-16 h-16 rounded-full ${
                isListening 
                  ? 'bg-red-500 hover:bg-red-600 glow-primary' 
                  : 'bg-indigo-600 hover:bg-indigo-700'
              } text-white btn-scale`}
              data-testid="voice-mic-btn"
            >
              {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </Button>

            {transcript && !isListening && (
              <Button
                onClick={handleSend}
                className="bg-green-500 hover:bg-green-600 text-white px-6"
                data-testid="voice-send-btn"
              >
                Send Message
              </Button>
            )}
          </div>

          {/* Help text */}
          <p className="text-white/40 text-sm mt-8">
            {isListening ? 'Click to stop and send' : 'Click the microphone to start'}
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
