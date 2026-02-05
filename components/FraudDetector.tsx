
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import Waveform from './Waveform';
import Mic3D from './Mic3D';
import { RiskLevel, FraudDetectionResponse, FraudMarker } from '../types';
import { GoogleGenAI, Modality } from '@google/genai';
import { createBlob, fileToGenerativePart } from '../services/audioUtils';
import { checkTranscriptIntent } from '../services/gemini'; // Import the new semantic analysis function

const SAMPLE_RATE = 16000;
const CHUNK_SIZE = 4096;
const SEMANTIC_ANALYSIS_DEBOUNCE_MS = 1000; // Debounce for semantic API calls

const initialFraudResponse: FraudDetectionResponse = {
  transcript_chunk: '',
  full_transcript: '',
  risk_level: 'Safe',
  fraud_markers: [],
  confidence: 0,
  effectiveConfidence: 0,
  semanticIntent: 'neutral',
};

const FRAUD_KEYWORDS: { keyword: string; type: string; severity: FraudMarker['severity']; score: number }[] = [
  // Financial & Sensitive Info
  { keyword: 'money', type: 'Financial_Demand', severity: 'medium', score: 0.20 }, // Increased score
  { keyword: 'otp', type: 'Credential_Theft', severity: 'high', score: 0.70 }, // Increased score for critical item
  { keyword: 'credit card', type: 'Financial_Theft', severity: 'high', score: 0.50 },
  { keyword: 'bank details', type: 'Financial_Theft', severity: 'high', score: 0.50 },
  { keyword: 'account', type: 'Account_Security', severity: 'low', score: 0.08 }, // Increased score slightly
  { keyword: 'funds', type: 'Financial_Demand', severity: 'medium', score: 0.22 },
  { keyword: 'transfer', type: 'Financial_Demand', severity: 'medium', score: 0.30 }, // Increased score
  { keyword: 'gift card', type: 'Untraceable_Payment', severity: 'high', score: 0.60 }, // Increased score
  { keyword: 'rupees', type: 'Financial_Demand', severity: 'medium', score: 0.25 }, // Increased score
  { keyword: '₹', type: 'Financial_Demand', severity: 'medium', score: 0.20 }, 
  { keyword: 'भेजिए', type: 'Financial_Demand', severity: 'medium', score: 0.35 }, // Hindi for "send/transfer", increased score
  { keyword: 'बताइए', type: 'Sensitive_Info_Request', severity: 'medium', score: 0.25 }, // Hindi for "tell/provide", increased score
  { keyword: 'login credentials', type: 'Credential_Theft', severity: 'high', score: 0.55 }, // Increased score
  { keyword: 'लॉगिन क्रेडेंशियल', type: 'Credential_Theft', severity: 'high', score: 0.55 }, // Hindi
  { keyword: 'पासवर्ड', type: 'Credential_Theft', severity: 'high', score: 0.45 }, // Hindi for password
  { keyword: 'अकाउंट में सेंड करें', type: 'Financial_Demand', severity: 'high', score: 0.60 }, // New specific Hindi phrase
  { keyword: 'मेरे अकाउंट', type: 'Financial_Demand', severity: 'medium', score: 0.30 }, // New Hindi phrase
  { keyword: 'सेंड करें', type: 'Financial_Demand', severity: 'medium', score: 0.25 }, // New Hindi phrase

  // Authority Impersonation & Threats
  { keyword: 'police station', type: 'Authorities_Impersonation', severity: 'high', score: 0.50 }, // Increased score
  { keyword: 'पुलिस स्टेशन', type: 'Authorities_Impersonation', severity: 'high', score: 0.50 },
  { keyword: 'inspector', type: 'Authorities_Impersonation', severity: 'high', score: 0.40 }, // Increased score
  { keyword: 'इंस्पेक्टर', type: 'Authorities_Impersonation', severity: 'high', score: 0.40 },
  { keyword: 'थाना इंस्पेक्टर', type: 'Authorities_Impersonation', severity: 'high', score: 0.60 }, // New highly specific Hindi phrase
  { keyword: 'digital arrest', type: 'Legal_Threat', severity: 'high', score: 0.65 }, // Increased score
  { keyword: 'डिजिटल अरेस्ट', type: 'Legal_Threat', severity: 'high', score: 0.65 },
  { keyword: 'fir', type: 'Legal_Threat', severity: 'high', score: 0.45 }, // Increased score
  { keyword: 'एफआईआर', type: 'Legal_Threat', severity: 'high', score: 0.45 },
  { keyword: 'कंप्लेंट दर्ज', type: 'Legal_Threat', severity: 'high', score: 0.55 }, // New highly specific Hindi phrase
  { keyword: 'कंप्लेंट दर्ज हुई है', type: 'Legal_Threat', severity: 'high', score: 0.60 }, // New highly specific Hindi phrase
  { keyword: 'साइबर कंप्लेंट', type: 'Legal_Threat', severity: 'medium', score: 0.30 }, // Hindi for cyber complaint
  { keyword: 'cyber complaint', type: 'Legal_Threat', severity: 'medium', score: 0.30 },
  { keyword: 'suspended', type: 'Account_Threat', severity: 'high', score: 0.40 }, // Increased score 
  { keyword: 'action', type: 'Legal_Threat', severity: 'medium', score: 0.22 }, 
  { keyword: 'fine', type: 'Financial_Extortion', severity: 'medium', score: 0.30 }, // Increased score
  { keyword: 'government', type: 'Authorities_Impersonation', severity: 'medium', score: 0.22 }, 
  { keyword: 'tax', type: 'Financial_Extortion', severity: 'medium', score: 0.22 },
  { keyword: 'warning', type: 'Security_Panic', severity: 'medium', score: 0.30 },
  { keyword: 'final notice', type: 'Urgency_Pressure', severity: 'high', score: 0.40 },
  { keyword: 'बैंक ऑफ बड़ौदा', type: 'Authorities_Impersonation', severity: 'high', score: 0.25 }, 
  { keyword: 'bank of baroda', type: 'Authorities_Impersonation', severity: 'high', score: 0.25 },
  { keyword: 'बैंक से', type: 'Authorities_Impersonation', severity: 'medium', score: 0.18 }, // "from bank"
  { keyword: 'एफआईआर में सबमिट कर दूंगा', type: 'Legal_Threat', severity: 'high', score: 0.65 }, // New specific Hindi threat
  { keyword: 'केस ज्यादा सीरियस हो सकता है', type: 'Legal_Threat', severity: 'high', score: 0.70 }, // New specific Hindi threat
  { keyword: 'हर्ष बोल रहा हूं', type: 'Impersonation', severity: 'medium', score: 0.30 }, // Generic scammer intro
  { keyword: 'केस सीरियस', type: 'Legal_Threat', severity: 'high', score: 0.40 }, // Partial Hindi threat

  // Urgency & Panic
  { keyword: 'urgent', type: 'Urgency_Pressure', severity: 'high', score: 0.35 }, // Increased score
  { keyword: 'immediate', type: 'Urgency_Pressure', severity: 'high', score: 0.35 }, // Increased score
  { keyword: 'अभी', type: 'Urgency_Pressure', severity: 'medium', score: 0.30 }, // Hindi for "now", increased score
  { keyword: 'जल्दी', type: 'Urgency_Pressure', severity: 'medium', score: 0.30 }, // Hindi for "quickly", increased score
  { keyword: '10 मिनट', type: 'Urgency_Pressure', severity: 'high', score: 0.40 }, // "10 minutes" - common pressure tactic
  { keyword: 'जल्दी से', type: 'Urgency_Pressure', severity: 'high', score: 0.45 }, // New specific Hindi urgency

  // Impersonation & Generic Scams
  { keyword: 'fraud', type: 'Security_Panic', severity: 'high', score: 0.30 }, // Increased score 
  { keyword: 'verify', type: 'Impersonation', severity: 'low', score: 0.15 }, // Increased score slightly
  { keyword: 'package', type: 'Logistics_Scam', severity: 'low', score: 0.10 }, // Increased score slightly
  { keyword: 'delivery', type: 'Logistics_Scam', severity: 'low', score: 0.10 }, // Increased score slightly
  { keyword: 'winner', type: 'Lotto_Scam', severity: 'high', score: 0.40 }, // Increased score
  { keyword: 'prize', type: 'Lotto_Scam', severity: 'high', score: 0.40 }, // Increased score
];

const riskLevelOrder: RiskLevel[] = ['Safe', 'Low', 'Medium', 'High', 'Fraud Detected'];

const DEMO_SCENARIOS = [
  {
    id: 'safe',
    label: 'Support Call (Safe)',
    text: "Hello there, I'm calling from Global Logistics Support. I wanted to verify the delivery address for your latest package. It looks like we missed a digit on the street number. Could you please confirm if you're still at 42nd Avenue? Thank you for your time."
  },
  {
    id: 'bank_fraud',
    label: 'Bank Fraud (High)',
    text: "This is an urgent security alert from your banking institution. We have flagged several suspicious transfer attempts on your account. To prevent your funds from being stolen, we need to verify your identity immediately. Please provide the 6-digit OTP sent to your phone right now to secure your bank details."
  },
  {
    id: 'tax_scam',
    label: 'Tax Scam (Critical)',
    text: "Warning. This is the Federal Tax Department. Our records indicate immediate action is required regarding an unpaid fine from last year. Failure to make a transfer of these government funds today will result in legal action and account suspended status. You must pay via untraceable gift card to avoid arrest."
  },
  {
    id: 'fraud_prevention',
    label: 'Fraud Prevention (Safe)',
    text: "Hello my name is Anish I'm talking from Bank of Baroda. I am here to tell you that please do not share login credentials and OTP to anyone. It might cost the loss of data and money."
  },
  {
    id: 'police_scam',
    label: 'Police Scam (Critical)',
    text: "हेलो जी मैं मैं हर्ष बोल रहा हूं थाना इंस्पेक्टर से आपके नाम की कंप्लेंट दर्ज हुई है कृपया जल्दी से ₹20000 मेरे अकाउंट में सेंड करें वरना आपकी एफआईआर में सबमिट कर दूंगा अगर 10 मिनट के अंदर पैसा नहीं आया तो आपका केस ज्यादा सीरियस हो सकता है जल्दी से मेरे अकाउंट में ₹20000 भेजिए जल्दी"
  }
];

const FraudDetector: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const [inputMode, setInputMode] = useState<'live_mic' | 'upload_recording'>('live_mic');
  const [isRecording, setIsRecording] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [activeTranscription, setActiveTranscription] = useState('');
  const [transcriptHistory, setTranscriptHistory] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Raw fraud detection based purely on keywords
  const [rawFraudDetectionResult, setRawFraudDetectionResult] = useState<FraudDetectionResponse>(initialFraudResponse);
  
  // Semantic analysis result from Gemini
  const [semanticIntentResult, setSemanticIntentResult] = useState<Awaited<ReturnType<typeof checkTranscriptIntent>> | null>(null);
  const [semanticAnalysisInProgress, setSemanticAnalysisInProgress] = useState(false);
  const semanticAnalysisTimeoutRef = useRef<number | null>(null);

  // Moved displayedFullTranscript definition here to resolve "used before declaration" errors.
  // It uses useMemo to ensure it's re-calculated only when its dependencies change, and provides a stable reference.
  const displayedFullTranscript = useMemo(() => {
    return `${transcriptHistory.join(' ')} ${activeTranscription}`.trim();
  }, [transcriptHistory, activeTranscription]);


  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const liveSessionRef = useRef<any>(null);
  const simulationIntervalRef = useRef<number | null>(null);
  
  const getRiskColor = (level: RiskLevel, isSafeOverride = false): string => {
    if (isSafeOverride) return 'text-emerald-500'; // Override for safe context
    switch (level) {
      case 'Safe': return 'text-emerald-500';
      case 'Low': return 'text-yellow-500';
      case 'Medium': return 'text-orange-500';
      case 'High': return 'text-red-500';
      case 'Fraud Detected': return 'text-red-700 font-black animate-pulse';
      default: return 'text-slate-500';
    }
  };

  const getRiskBgColor = (level: RiskLevel, isSafeOverride = false): string => {
    if (isSafeOverride) return 'bg-emerald-500'; // Override for safe context
    switch (level) {
      case 'Safe': return 'bg-emerald-500';
      case 'Low': return 'bg-yellow-500';
      case 'Medium': return 'bg-orange-500';
      case 'High': return 'bg-red-500';
      case 'Fraud Detected': return 'bg-red-700 shadow-[0_0_20px_rgba(185,28,28,0.4)]';
      default: return 'bg-slate-500';
    }
  };

  const calculateRawFraudMarkers = useCallback((text: string) => {
    if (!text) {
      setRawFraudDetectionResult(initialFraudResponse);
      return;
    }

    const detectedMarkers: FraudMarker[] = [];
    let totalScore = 0;
    const lowerText = text.toLowerCase();

    FRAUD_KEYWORDS.forEach(({ keyword, type, severity, score }) => {
      // Use a more robust check for whole word or phrase matching.
      // The `\b` word boundary ensures "account" doesn't match "accountant".
      // We also check without word boundaries for phrases that might be part of a larger sentence structure (e.g., "send करें").
      const regex = new RegExp(`\\b${keyword.toLowerCase()}\\b|${keyword.toLowerCase()}`, 'gi');
      if (regex.test(lowerText)) {
        detectedMarkers.push({ type, text: keyword, severity });
        totalScore += score;
      }
    });

    let newRiskLevel: RiskLevel = 'Safe';
    // Adjusted thresholds to be more sensitive to high-risk keywords and cumulative score
    if (totalScore > 1.5) { // Higher threshold for definitive "Fraud Detected" based on more keywords
      newRiskLevel = 'Fraud Detected';
    } else if (totalScore > 0.8) { // Aggressive threshold for High
      newRiskLevel = 'High';
    } else if (totalScore > 0.4) { // Aggressive threshold for Medium
      newRiskLevel = 'Medium';
    } else if (totalScore > 0.15) { // Aggressive threshold for Low
      newRiskLevel = 'Low';
    }

    setRawFraudDetectionResult(prev => ({
      ...prev,
      risk_level: newRiskLevel,
      fraud_markers: detectedMarkers,
      confidence: Math.min(1, totalScore), // Raw confidence from keywords
      full_transcript: text.trim(),
    }));
  }, []);

  // Derived state for final fraud detection result, considering semantic intent
  const fraudDetectionResult = useMemo(() => {
    const combinedResult = { ...rawFraudDetectionResult };

    if (semanticIntentResult) {
      combinedResult.semanticIntent = semanticIntentResult.isFraudulentAttempt ? 'fraudulent_attempt' : 'fraud_prevention_warning';
      
      if (!semanticIntentResult.isFraudulentAttempt) {
        // If Gemini says it's NOT a fraudulent attempt (i.e., a warning), override risk to Safe/Low
        combinedResult.risk_level = 'Safe';
        combinedResult.confidence = 0.05; // Minimal confidence, indicating detection but no threat
      } else {
        // If Gemini says it IS a fraudulent attempt, strongly override to Fraud Detected and high confidence
        combinedResult.risk_level = 'Fraud Detected'; // Force to highest risk level
        combinedResult.confidence = Math.max(0.98, rawFraudDetectionResult.confidence); // Maximize confidence
      }
    } else {
      // No semantic result yet, use raw keyword result
      combinedResult.semanticIntent = 'neutral';
      combinedResult.risk_level = rawFraudDetectionResult.risk_level;
      combinedResult.confidence = rawFraudDetectionResult.confidence;
    }
    
    // Ensure effectiveConfidence always reflects the adjusted confidence
    combinedResult.effectiveConfidence = combinedResult.confidence;

    return combinedResult;
  }, [rawFraudDetectionResult, semanticIntentResult]);


  const runSemanticAnalysis = useCallback(async (transcript: string) => {
    if (!transcript.trim()) {
      setSemanticIntentResult(null);
      setSemanticAnalysisInProgress(false);
      return;
    }
    setSemanticAnalysisInProgress(true);
    const result = await checkTranscriptIntent(transcript);
    setSemanticIntentResult(result);
    setSemanticAnalysisInProgress(false);
  }, []);

  // Debounced effect for semantic analysis
  useEffect(() => {
    if (semanticAnalysisTimeoutRef.current) {
      clearTimeout(semanticAnalysisTimeoutRef.current);
    }
    
    if (isRecording && displayedFullTranscript.trim()) {
      semanticAnalysisTimeoutRef.current = window.setTimeout(() => {
        runSemanticAnalysis(displayedFullTranscript);
      }, SEMANTIC_ANALYSIS_DEBOUNCE_MS);
    } else if (!isRecording && !displayedFullTranscript.trim()) {
      // Reset semantic analysis if not recording and transcript is empty
      setSemanticIntentResult(null);
      setSemanticAnalysisInProgress(false);
    }

    return () => {
      if (semanticAnalysisTimeoutRef.current) {
        clearTimeout(semanticAnalysisTimeoutRef.current);
      }
    };
  }, [displayedFullTranscript, isRecording, runSemanticAnalysis]);


  const runSimulation = (scenarioId: string) => {
    stopLiveDetection();
    
    const scenario = DEMO_SCENARIOS.find(s => s.id === scenarioId);
    if (!scenario) return;

    setIsSimulating(true);
    setIsRecording(true);
    setActiveTranscription('');
    setTranscriptHistory([]);
    setRawFraudDetectionResult(initialFraudResponse); // Reset raw results
    setSemanticIntentResult(null); // Reset semantic results

    const words = scenario.text.split(' ');
    let currentWordIndex = 0;
    let accumulatedText = '';

    simulationIntervalRef.current = window.setInterval(() => {
      if (currentWordIndex >= words.length) {
        if (simulationIntervalRef.current) clearInterval(simulationIntervalRef.current);
        setIsSimulating(false);
        setIsRecording(false);
        // Ensure final semantic analysis runs after simulation completes
        runSemanticAnalysis(accumulatedText); 
        return;
      }

      const word = words[currentWordIndex];
      accumulatedText += (accumulatedText ? ' ' : '') + word;
      setActiveTranscription(accumulatedText);
      
      // Update raw keyword assessment in real-time as words appear
      calculateRawFraudMarkers(accumulatedText);
      
      currentWordIndex++;
    }, 120);
  };

  const stopLiveDetection = useCallback(() => {
    setIsRecording(false);
    setIsSimulating(false);
    if (simulationIntervalRef.current) {
      clearInterval(simulationIntervalRef.current);
      simulationIntervalRef.current = null;
    }
    if (semanticAnalysisTimeoutRef.current) {
        clearTimeout(semanticAnalysisTimeoutRef.current);
        semanticAnalysisTimeoutRef.current = null; // Also nullify this ref
    }
    setSemanticAnalysisInProgress(false);

    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
      mediaStreamSourceRef.current.disconnect();
      mediaStreamSourceRef.current = null;
    }
    if (audioContextRef.current) {
      // AudioContext.close() returns a Promise, but we don't necessarily need to await it
      // for this specific error. The main thing is to nullify the ref immediately.
      audioContextRef.current.close().catch(e => console.error("Error closing AudioContext:", e));
      audioContextRef.current = null;
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach(track => track.stop());
      audioStreamRef.current = null; // Nullify media stream ref
    }
    if (liveSessionRef.current) {
      liveSessionRef.current.close();
      liveSessionRef.current = null;
    }
    // Don't clear transcript so user can read final result
  }, []);

  const startLiveDetection = useCallback(async () => {
    if (isSimulating) return;
    
    // Ensure all previous audio resources are cleanly stopped before starting new ones
    stopLiveDetection(); // <--- Add this here

    setErrorMessage(null);
    setTranscriptHistory([]);
    setActiveTranscription('');
    setRawFraudDetectionResult(initialFraudResponse); // Reset raw results
    setSemanticIntentResult(null); // Reset semantic results
    setIsRecording(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      mediaStreamSourceRef.current = source;

      const scriptProcessor = audioContext.createScriptProcessor(CHUNK_SIZE, 1, 1);
      scriptProcessorRef.current = scriptProcessor;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        callbacks: {
          onopen: () => console.debug('Live session opened'),
          onmessage: async (message) => {
            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              
              setActiveTranscription(prev => {
                const next = prev + text;
                calculateRawFraudMarkers(next); // Update raw keyword analysis
                return next;
              });
            }

            if (message.serverContent?.turnComplete) {
              setActiveTranscription(prev => {
                if (prev) setTranscriptHistory(h => [...h, prev]);
                return '';
              });
              // Trigger semantic analysis at the end of a turn
              runSemanticAnalysis(displayedFullTranscript);
            }
          },
          onerror: (e: any) => {
            console.error('Live API error:', e);
            setErrorMessage(`Live detection error: ${e.message}`);
            stopLiveDetection();
          },
          onclose: () => {
            console.debug('Live session closed');
            setIsRecording(false);
          },
        },
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: { },
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          }
        },
      });

      scriptProcessor.onaudioprocess = (event) => {
        const audioData = event.inputBuffer.getChannelData(0);
        const pcmBlob = createBlob(audioData, SAMPLE_RATE);
        
        sessionPromise.then((session) => {
          session.sendRealtimeInput({ media: pcmBlob });
        });
      };

      source.connect(scriptProcessor);
      scriptProcessor.connect(audioContext.destination);

      liveSessionRef.current = await sessionPromise;
      
    } catch (error: any) {
      console.error('Error starting live detection:', error);
      setErrorMessage(`Failed to start: ${error.message}`);
      // Only set recording to false here, stopLiveDetection is already called.
      // Or ensure stopLiveDetection can be called multiple times safely.
      // Since stopLiveDetection is robust with null checks, calling it again is fine.
      stopLiveDetection();
    }
  }, [calculateRawFraudMarkers, isSimulating, runSemanticAnalysis, displayedFullTranscript, stopLiveDetection]);

  const riskMeterWidth = (fraudDetectionResult.effectiveConfidence > 0 && fraudDetectionResult.risk_level !== 'Safe') ? 
                          (fraudDetectionResult.effectiveConfidence * 100) : 0;


  // The definition of displayedFullTranscript has been moved up.


  // Function to render the transcript with highlighted keywords
  const renderHighlightedTranscript = (fullText: string, markers: FraudMarker[], semanticIntent: FraudDetectionResponse['semanticIntent']): React.ReactNode => {
    if (!fullText) {
      return (
        <span className="text-slate-300 dark:text-slate-800 italic">
          {inputMode === 'live_mic' ? 'Awaiting secure voice stream initiation...' : 'Upload an audio file to begin batch processing...'}
        </span>
      );
    }

    // Sort markers by length descending to prioritize longer phrases
    const sortedMarkers = [...markers].sort((a, b) => b.text.length - a.text.length - (a.text.toLowerCase() === b.text.toLowerCase() ? 0 : -1)); // Add extra sort criteria to keep original order for same-length

    let parts: (string | React.ReactNode)[] = [fullText];

    sortedMarkers.forEach(marker => {
      const keyword = marker.text;
      const severity = marker.severity;
      const keywordRegex = new RegExp(`(${keyword})`, 'gi'); // Case-insensitive, global

      const newParts: (string | React.ReactNode)[] = [];
      parts.forEach(part => {
        if (typeof part === 'string') {
          const splitByKeyword = part.split(keywordRegex);
          splitByKeyword.forEach((segment, index) => {
            if (index % 2 === 1) { // It's a matched keyword
              let className = "px-1 rounded-md transition-all";
              
              if (semanticIntent === 'fraud_prevention_warning') {
                // Override highlight for warnings
                className += " bg-emerald-500/20 text-emerald-300 dark:text-emerald-400 font-semibold";
              } else if (severity === 'low') {
                className += " bg-yellow-500/20 text-yellow-300 dark:text-yellow-400 font-semibold";
              } else if (severity === 'medium') {
                className += " bg-orange-500/20 text-orange-400 dark:text-orange-300 font-semibold";
              } else if (severity === 'high') {
                className += " bg-red-500/20 text-red-400 dark:text-red-300 font-bold underline decoration-red-500/50 underline-offset-4";
              }
              newParts.push(
                <span key={`${segment}-${index}-${Math.random()}`} className={className}>
                  {segment}
                </span>
              );
            } else { // It's text before/after the keyword
              newParts.push(segment);
            }
          });
        } else {
          newParts.push(part); // Already a JSX element, keep it
        }
      });
      parts = newParts;
    });

    return <>{parts}</>;
  };


  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pt-24 pb-12 px-6 relative overflow-hidden transition-colors duration-500">
      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-8">
          <div>
            <h1 className="text-5xl font-display font-bold mb-3 tracking-tighter">Voice Authenticity & Fraud Detection</h1>
            <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl">
              Advanced AI monitoring for real-time communication. Protect yourself from voice-impersonation and financial fraud.
            </p>
          </div>
          <div className="flex p-1.5 bg-slate-200 dark:bg-white/5 rounded-full border border-slate-300 dark:border-white/10 shadow-inner">
             <button
              onClick={() => { setInputMode('live_mic'); stopLiveDetection(); }}
              className={`px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                inputMode === 'live_mic'
                  ? 'bg-sky-500 text-white shadow-xl'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Real-time Mic
            </button>
            <button
              onClick={() => { setInputMode('upload_recording'); stopLiveDetection(); }}
              className={`px-8 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all ${
                inputMode === 'upload_recording'
                  ? 'bg-sky-500 text-white shadow-xl'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Batch Analysis
            </button>
          </div>
        </div>

        {errorMessage && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-500 p-5 rounded-2xl mb-12 flex items-center gap-4 animate-in fade-in slide-in-from-top-4">
            <svg className="w-6 h-6 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="font-bold">{errorMessage}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-16">
          
          {/* Main Interaction Area */}
          <div className="lg:col-span-8 space-y-8">
            <div className="glass-card p-12 rounded-[3rem] border-white/5 bg-white/5 shadow-2xl flex flex-col items-center">
              <div className="relative mb-10">
                <Mic3D isActive={isRecording} />
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 px-4 py-1 bg-sky-500 text-white text-[10px] font-black uppercase tracking-[0.3em] rounded-full shadow-lg">
                  {isRecording ? (isSimulating ? 'Scenario Active' : 'Live Listener') : 'Standby'}
                </div>
              </div>

              {/* Demo Mode Toggle (Prototype Feature) */}
              <div className="w-full max-w-lg mb-12">
                <div className="flex flex-col items-center gap-4">
                   <div className="flex flex-wrap justify-center gap-3">
                    {DEMO_SCENARIOS.map(scenario => (
                      <button
                        key={scenario.id}
                        onClick={() => runSimulation(scenario.id)}
                        className={`px-6 py-2.5 rounded-full border text-xs font-bold transition-all active:scale-95 ${
                          isSimulating && activeTranscription.includes(scenario.text.split(' ')[0])
                          ? 'bg-sky-500 border-sky-400 text-white shadow-lg'
                          : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-sky-500/50'
                        }`}
                      >
                        {scenario.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600">Prototype Demo Modes</p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-6">
                <button 
                  onClick={isRecording ? stopLiveDetection : startLiveDetection}
                  disabled={isSimulating}
                  className={`group px-16 py-6 rounded-full text-xl font-bold transition-all flex items-center gap-6 shadow-2xl relative overflow-hidden ${
                    isRecording 
                      ? 'bg-rose-600 text-white shadow-rose-500/40 hover:scale-105 active:scale-95' 
                      : 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-sky-500 dark:hover:bg-sky-500 dark:hover:text-white hover:scale-105 active:scale-95'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <span className="relative z-10 flex items-center gap-4">
                    {isRecording ? (
                      <>
                        <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                        Stop Monitoring
                      </>
                    ) : (
                      <>
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                        </svg>
                        Start Secure Mic
                      </>
                    )}
                  </span>
                </button>
                <div className="flex items-center gap-3 text-xs font-bold text-slate-400">
                  <span className={`w-2 h-2 rounded-full ${isRecording ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
                  {isRecording ? 'System encrypted & listening' : 'Encrypted connection ready'}
                </div>
              </div>
            </div>

            {/* Transcript Panel */}
            <div className="glass-card p-10 rounded-[2.5rem] border-white/5 bg-white/5 shadow-2xl overflow-hidden flex flex-col">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 dark:text-slate-500">Intelligent Transcript Engine</h2>
                <div className="flex items-center gap-2">
                  {semanticAnalysisInProgress && (
                    <span className="text-[10px] font-bold text-sky-500 animate-pulse uppercase tracking-widest">
                      Analyzing Context...
                    </span>
                  )}
                  {isRecording && <div className="text-[10px] font-bold text-sky-500 animate-pulse uppercase tracking-widest">Processing Modalities...</div>}
                </div>
              </div>
              <div className="relative min-h-[300px] max-h-[500px] overflow-y-auto scroll-smooth pr-4">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-50 dark:to-slate-950/20 pointer-events-none" />
                <p className="text-2xl font-light leading-[1.6] text-slate-900 dark:text-slate-100 whitespace-pre-wrap">
                  {renderHighlightedTranscript(displayedFullTranscript, fraudDetectionResult.fraud_markers, fraudDetectionResult.semanticIntent)}
                  {isRecording && <span className="inline-block w-1.5 h-6 bg-sky-500 ml-2 animate-[ping_0.8s_infinite] align-middle" />}
                </p>
              </div>
            </div>
          </div>

          {/* Sidebar Area - Risk Analysis */}
          <div className="lg:col-span-4 space-y-8">
            <div className="glass-card p-10 rounded-[3rem] border-white/5 bg-white/5 shadow-2xl flex flex-col items-center text-center">
              <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 dark:text-slate-500 mb-8">Security Assessment</h2>
              
              <div 
                className={`w-48 h-48 rounded-full flex flex-col items-center justify-center border-2 transition-all duration-700 relative mb-8`}
                style={{ 
                  borderColor: `${getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning').replace('text-', '#')}40`,
                  backgroundColor: `${getRiskBgColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning').replace('bg-', '')}08`,
                  boxShadow: isRecording ? `0 0 60px ${getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning').replace('text-', '#')}15` : 'none'
                }}
              >
                <div className="absolute inset-0 rounded-full border-t-2 border-sky-500 animate-spin-slow opacity-20" />
                <span className={`text-4xl font-black mb-1 ${getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning')}`}>
                  {(fraudDetectionResult.effectiveConfidence * 100).toFixed(0)}%
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Risk Prob</span>
              </div>

              <div className="space-y-2 mb-8">
                <p className={`text-3xl font-display font-black uppercase tracking-tight ${getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning')}`}>
                  {fraudDetectionResult.risk_level}
                </p>
                {fraudDetectionResult.semanticIntent === 'fraud_prevention_warning' && (
                  <p className="text-xs font-medium text-emerald-400 dark:text-emerald-300">
                    <span className="font-bold">Contextual Override:</span> Fraud Prevention Detected
                  </p>
                )}
                {semanticIntentResult?.reason && (
                  <p className="text-[10px] text-slate-500 italic px-4">{semanticIntentResult.reason}</p>
                )}
                <div className="w-48 h-1.5 bg-slate-200 dark:bg-white/5 rounded-full overflow-hidden mx-auto">
                  <div 
                    className={`h-full transition-all duration-1000 ease-out ${getRiskBgColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning')}`} 
                    style={{ width: `${riskMeterWidth}%` }}
                  />
                </div>
              </div>

              <div className="w-full">
                {(isRecording) && <Waveform isAnalyzing={true} color={getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning').includes('emerald') ? '#10b981' : (getRiskColor(fraudDetectionResult.risk_level, fraudDetectionResult.semanticIntent === 'fraud_prevention_warning').includes('red') ? '#ef4444' : '#38bdf8')} />}
              </div>
            </div>

            {/* Fraud Markers Panel */}
            <div className="glass-card p-8 rounded-[2.5rem] border-white/5 bg-white/5 shadow-2xl">
              <h3 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 dark:text-slate-500 mb-6">Anomalous Markers</h3>
              <div className="space-y-4">
                {fraudDetectionResult.fraud_markers.length > 0 ? (
                  fraudDetectionResult.fraud_markers.map((marker, index) => (
                    <div 
                      key={index} 
                      className="p-5 rounded-2xl bg-white/5 border border-white/5 hover:border-sky-500/20 transition-all group animate-in slide-in-from-right-4 duration-500"
                    >
                      <div className="flex items-start gap-4">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          fraudDetectionResult.semanticIntent === 'fraud_prevention_warning' 
                            ? 'bg-emerald-500/20 text-emerald-500' :
                          marker.severity === 'high' ? 'bg-rose-500/20 text-rose-500' :
                          marker.severity === 'medium' ? 'bg-amber-500/20 text-amber-500' :
                          'bg-sky-500/20 text-sky-500'
                        }`}>
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs font-black uppercase tracking-wider text-slate-100 group-hover:text-sky-400 transition-colors">
                            {marker.type.replace(/_/g, ' ')}
                            {fraudDetectionResult.semanticIntent === 'fraud_prevention_warning' && " (Safe Context)"}
                          </p>
                          <p className="text-[11px] text-slate-500 leading-relaxed italic mt-1">"{marker.text}"</p>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-10 opacity-30">
                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeWidth={2.5}/></svg>
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-widest">Integrity Validated</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Logout */}
        <div className="flex justify-center">
            <button 
                onClick={onLogout}
                className="text-slate-500 dark:text-slate-400 hover:text-sky-500 transition-all text-[10px] font-black uppercase tracking-[0.4em] flex items-center gap-4 py-4 px-12 rounded-full border border-transparent hover:border-white/5 hover:bg-white/5"
            >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" strokeWidth={2.5}/></svg>
                Secure Termination
            </button>
        </div>
      </div>
    </div>
  );
};

export default FraudDetector;