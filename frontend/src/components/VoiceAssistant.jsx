import React, { useState, useEffect, useRef } from 'react';
import { motion, useDragControls } from 'framer-motion';
import { X, Mic, MicOff, Volume2, VolumeX, Globe, Bot, Loader2, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL;

export default function VoiceAssistant({ isActive, onClose, onMessage, chatbotName, sessionId, language: initialLanguage }) {
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const [error, setError] = useState('');
  const [language, setLanguage] = useState(initialLanguage || 'en');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState('nova');
  const [permissionStatus, setPermissionStatus] = useState('prompt'); // 'granted', 'denied', 'prompt'
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const streamRef = useRef(null);

  // Language options
  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'hi', name: 'हिंदी', flag: '🇮🇳' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' },
    { code: 'bn', name: 'বাংলা', flag: '🇮🇳' },
  ];

  // Voice options
  const voices = [
    { id: 'nova', name: 'Nova', desc: 'Energetic' },
    { id: 'alloy', name: 'Alloy', desc: 'Neutral' },
    { id: 'echo', name: 'Echo', desc: 'Calm' },
    { id: 'shimmer', name: 'Shimmer', desc: 'Cheerful' },
    { id: 'onyx', name: 'Onyx', desc: 'Deep' },
  ];

  useEffect(() => {
    if (initialLanguage) {
      setLanguage(initialLanguage);
    }
  }, [initialLanguage]);

  useEffect(() => {
    // Check microphone permission on mount
    checkMicrophonePermission();
    
    return () => {
      stopRecording();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const checkMicrophonePermission = async () => {
    try {
      // Check if permissions API is available
      if (navigator.permissions && navigator.permissions.query) {
        const result = await navigator.permissions.query({ name: 'microphone' });
        setPermissionStatus(result.state);
        
        result.onchange = () => {
          setPermissionStatus(result.state);
        };
      }
    } catch (err) {
      console.log('Permissions API not fully supported');
    }
  };

  const requestMicrophonePermission = async () => {
    try {
      setError('');
      
      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: true 
      });
      
      // Permission granted - stop the test stream
      stream.getTracks().forEach(track => track.stop());
      setPermissionStatus('granted');
      toast.success('Microphone access granted!');
      
      return true;
    } catch (err) {
      console.error('Microphone permission error:', err);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermissionStatus('denied');
        setError('Microphone access denied. Please enable it in your browser settings and reload the page.');
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found. Please connect a microphone and try again.');
      } else if (err.name === 'NotSupportedError') {
        setError('Your browser does not support microphone access. Please use Chrome, Firefox, or Edge.');
      } else {
        setError(`Microphone error: ${err.message}. Make sure you're using HTTPS.`);
      }
      
      return false;
    }
  };

  const startRecording = async () => {
    try {
      setError('');
      setTranscript('');
      setResponse('');
      
      // First check/request permission
      if (permissionStatus !== 'granted') {
        const granted = await requestMicrophonePermission();
        if (!granted) return;
      }
      
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
          channelCount: 1
        } 
      });
      
      streamRef.current = stream;
      audioChunksRef.current = [];
      
      // Try different MIME types for better compatibility
      let mimeType = 'audio/webm;codecs=opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'audio/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'audio/ogg';
          if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = ''; // Let browser choose
          }
        }
      }
      
      const options = mimeType ? { mimeType } : {};
      const mediaRecorder = new MediaRecorder(stream, options);
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        if (audioChunksRef.current.length > 0) {
          await processVoiceChat();
        }
      };
      
      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event.error);
        setError('Recording error. Please try again.');
        setIsListening(false);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(100);
      setIsListening(true);
      
    } catch (err) {
      console.error('Recording start error:', err);
      
      if (err.name === 'NotAllowedError') {
        setPermissionStatus('denied');
        setError('Microphone access denied. Click "Allow Microphone" to grant permission.');
      } else {
        setError(`Failed to start recording: ${err.message}`);
      }
      
      toast.error('Failed to access microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsListening(false);
  };

  const processVoiceChat = async () => {
    setIsProcessing(true);
    
    try {
      const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
      
      // Create form data for voice chat
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');
      formData.append('session_id', sessionId || '');
      formData.append('include_system_context', 'true');
      formData.append('language', language);
      formData.append('voice', selectedVoice);
      
      const response = await fetch(`${API_URL}/api/voice/chat`, {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const data = await response.json();
        
        // Update transcript and response
        setTranscript(data.text_response.split('\n')[0]?.substring(0, 100) || '');
        setResponse(data.text_response);
        
        // Play audio response if voice is enabled
        if (voiceEnabled && data.audio_base64) {
          await playAudio(data.audio_base64);
        }
        
        // Pass to parent for chat history
        if (onMessage) {
          onMessage(data.text_response);
        }
        
      } else {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Voice chat failed');
      }
      
    } catch (err) {
      console.error('Voice processing error:', err);
      setError(err.message || 'Failed to process voice. Please try again.');
      toast.error('Voice processing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const playAudio = async (base64Audio) => {
    try {
      setIsSpeaking(true);
      
      // Convert base64 to blob
      const binaryString = atob(base64Audio);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const audioBlob = new Blob([bytes], { type: 'audio/mp3' });
      const audioUrl = URL.createObjectURL(audioBlob);
      
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.onended = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      audio.onerror = () => {
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      await audio.play();
      
    } catch (err) {
      console.error('Audio playback error:', err);
      setIsSpeaking(false);
    }
  };

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  if (!isActive) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-xl bg-slate-900/90"
      data-testid="voice-assistant-overlay"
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

        {/* Robot AI Icon */}
        <motion.div
          className="w-24 h-24 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-2xl"
          animate={{
            boxShadow: isListening 
              ? ['0 0 20px rgba(99, 102, 241, 0.5)', '0 0 40px rgba(99, 102, 241, 0.8)', '0 0 20px rgba(99, 102, 241, 0.5)']
              : '0 0 20px rgba(99, 102, 241, 0.5)'
          }}
          transition={{ duration: 1, repeat: isListening ? Infinity : 0 }}
        >
          <Bot className="w-12 h-12 text-white" />
        </motion.div>

        {/* Title */}
        <h2 className="font-display text-2xl font-semibold text-white mb-2">
          {chatbotName} Voice Mode
        </h2>
        <p className="text-white/60 text-sm mb-6">
          Speak naturally in your language
        </p>

        {/* Permission denied warning */}
        {permissionStatus === 'denied' && (
          <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-xl">
            <div className="flex items-center justify-center gap-2 text-red-400 mb-2">
              <AlertCircle className="w-5 h-5" />
              <span className="font-medium">Microphone Access Required</span>
            </div>
            <p className="text-white/70 text-sm mb-3">
              Please allow microphone access in your browser settings to use voice mode.
            </p>
            <Button
              onClick={requestMicrophonePermission}
              variant="outline"
              className="border-red-400 text-red-400 hover:bg-red-500/20"
              data-testid="request-mic-btn"
            >
              <Mic className="w-4 h-4 mr-2" />
              Allow Microphone
            </Button>
          </div>
        )}

        {/* Controls Row */}
        <div className="flex items-center justify-center gap-4 mb-8">
          {/* Language Selector */}
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-[120px] bg-white/10 border-white/20 text-white" data-testid="voice-language-select">
              <Globe className="w-4 h-4 mr-2" />
              <SelectValue>
                {languages.find(l => l.code === language)?.flag} {language.toUpperCase()}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {languages.map(lang => (
                <SelectItem key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Voice Selector */}
          <Select value={selectedVoice} onValueChange={setSelectedVoice}>
            <SelectTrigger className="w-[120px] bg-white/10 border-white/20 text-white" data-testid="voice-type-select">
              <Volume2 className="w-4 h-4 mr-2" />
              <SelectValue>{selectedVoice}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {voices.map(voice => (
                <SelectItem key={voice.id} value={voice.id}>
                  {voice.name} - {voice.desc}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Voice Output Toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className={`text-white/70 hover:text-white ${voiceEnabled ? 'bg-white/10' : ''}`}
            data-testid="voice-output-toggle"
          >
            {voiceEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </Button>
        </div>

        {/* Waveform Visualizer */}
        <div className="flex items-center justify-center gap-1 h-24 mb-8">
          {[...Array(9)].map((_, i) => (
            <motion.div
              key={i}
              className={`w-2 rounded-full ${
                isListening ? 'bg-red-400' : 
                isSpeaking ? 'bg-green-400' : 
                isProcessing ? 'bg-yellow-400' : 'bg-white/20'
              }`}
              animate={{
                height: isListening || isSpeaking ? [16, 48 + Math.random() * 32, 16] : isProcessing ? [16, 32, 16] : 16,
              }}
              transition={{
                duration: 0.4,
                repeat: (isListening || isSpeaking || isProcessing) ? Infinity : 0,
                delay: i * 0.08,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

        {/* Status/Response Area */}
        <div className="min-h-[100px] mb-8 px-4">
          {error ? (
            <div className="text-red-400">
              <AlertCircle className="w-5 h-5 mx-auto mb-2" />
              <p>{error}</p>
            </div>
          ) : isProcessing ? (
            <div className="flex items-center justify-center gap-2 text-yellow-400">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing your system & processing...</span>
            </div>
          ) : response ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-left bg-white/10 rounded-xl p-4 max-h-48 overflow-y-auto"
            >
              <p className="text-white/90 text-sm whitespace-pre-wrap">{response}</p>
            </motion.div>
          ) : isListening ? (
            <motion.p
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-red-400 font-medium"
            >
              Listening... Speak now
            </motion.p>
          ) : isSpeaking ? (
            <p className="text-green-400 font-medium">Speaking...</p>
          ) : (
            <p className="text-white/50">Tap the microphone to start speaking</p>
          )}
        </div>

        {/* Main Control Button */}
        <div className="flex items-center justify-center gap-4">
          <Button
            onClick={toggleListening}
            disabled={isProcessing || permissionStatus === 'denied'}
            className={`w-20 h-20 rounded-full ${
              isListening 
                ? 'bg-red-500 hover:bg-red-600 animate-pulse' 
                : permissionStatus === 'denied'
                  ? 'bg-gray-500 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700'
            } text-white shadow-lg`}
            data-testid="voice-mic-btn"
          >
            {isProcessing ? (
              <Loader2 className="w-8 h-8 animate-spin" />
            ) : isListening ? (
              <MicOff className="w-8 h-8" />
            ) : (
              <Mic className="w-8 h-8" />
            )}
          </Button>

          {isSpeaking && (
            <Button
              onClick={stopSpeaking}
              variant="outline"
              className="border-white/30 text-white hover:bg-white/10"
              data-testid="stop-speaking-btn"
            >
              Stop Speaking
            </Button>
          )}
        </div>

        {/* Help text */}
        <p className="text-white/40 text-sm mt-8">
          {permissionStatus === 'denied'
            ? 'Enable microphone in browser settings to use voice'
            : isListening 
              ? 'Tap again to stop and send' 
              : isProcessing 
                ? 'Processing your request...'
                : 'Click the microphone to speak to IT support'}
        </p>
      </motion.div>
    </motion.div>
  );
}
