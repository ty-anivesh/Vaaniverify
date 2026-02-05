
export interface AnalysisResult {
  isAuthentic: boolean;
  confidence: number;
  reasoning: string;
  markers: {
    spectralDistortion: number;
    latencyJitter: number;
    syntheticArtifacts: boolean;
  };
}

export interface VoiceGenerationConfig {
  text: string;
  gender: 'male' | 'female';
  pitch: number;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  RECORDING = 'RECORDING',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export type RiskLevel = 'Safe' | 'Low' | 'Medium' | 'High' | 'Fraud Detected';

export interface FraudMarker {
  type: string; // e.g., "Urgency", "Impersonation", "OTP_Request"
  text: string; // The specific phrase or sentence that triggered the marker
  severity: 'low' | 'medium' | 'high';
}

export interface FraudDetectionResponse {
  transcript_chunk: string;
  full_transcript: string;
  risk_level: RiskLevel;
  fraud_markers: FraudMarker[];
  confidence: number; // Overall keyword-based confidence of the risk assessment
  semanticIntent?: 'fraudulent_attempt' | 'fraud_prevention_warning' | 'neutral'; // Overall intent from semantic analysis
  effectiveConfidence: number; // Final confidence after semantic adjustments
}
