export interface RiskAssessment {
  level: string;
  category: string;
  service: string;
  mitre: string;
}

export interface Mitigation {
  label: string;
  completed: boolean;
}

export interface Threat {
  id: string;
  timestamp: string;
  sourceIp: string;
  attackVector: string;
  severity: "Critical" | "Warning" | "Safe";
  confidence: string;
  status: "Active" | "Contained" | "Monitoring";
  rawSnippet: string;
  riskAssessment: RiskAssessment;
  mitigations: Mitigation[];
  summary: string;
}

export interface SecurityMetrics {
  totalLogsProcessed: number;
  aiThreatRate: string;
  criticalIncidents: number;
  activeIncidents: number;
  aiStudioLatency: string;
  healthStatus: "ONLINE" | "OFFLINE" | "DEGRADED";
}

export interface ThreatCategory {
  name: string;
  value: number;
  color: string;
}

export interface TimelinePoint {
  hour: string;
  logs: number;
  threats: number;
}

export interface DashboardData {
  metrics: SecurityMetrics;
  threatDistribution: ThreatCategory[];
  timelineData: TimelinePoint[];
  alerts: Threat[];
}

export interface SystemConfig {
  apiKey: string;
  model: string;
  temperature: number;
  batchSize: number;
  confidenceThreshold: number;
  autoMitigation: boolean;
  liveMonitoring: boolean;
}
