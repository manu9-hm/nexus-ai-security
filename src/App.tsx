import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  ShieldCheck,
  Activity,
  Terminal as TerminalIcon,
  Settings,
  Bell,
  Search,
  Cpu,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowRight,
  Database,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  Sliders,
  ChevronRight,
  Menu,
  X,
  Play,
  FileText,
  Info,
} from "lucide-react";
import ReactMarkdown from "react-markdown";

import LogIngestionAreaChart from "./components/charts/LogIngestionAreaChart";
import ThreatDonutChart from "./components/charts/ThreatDonutChart";
import { Threat, DashboardData, SystemConfig } from "./types";

export default function App() {
  // Navigation & UI State
  const [activeTab, setActiveTab] = useState<"dashboard" | "ingestion" | "threats" | "settings">("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [notifications, setNotifications] = useState<string[]>([
    "CRITICAL: Unauthorized access attempt detected on port 445 from internal subnet.",
    "AI Engine: Classifying 12 pending access payloads.",
    "System: Daily automated log rotation finished.",
  ]);
  const [showNotificationDropdown, setShowNotificationDropdown] = useState(false);

  // Core Security Data State
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [threats, setThreats] = useState<Threat[]>([]);
  const [selectedThreat, setSelectedThreat] = useState<Threat | null>(null);
  const [config, setConfig] = useState<SystemConfig>({
    apiKey: "",
    model: "gemini-3.5-flash",
    temperature: 0.2,
    batchSize: 1024,
    confidenceThreshold: 92,
    autoMitigation: true,
    liveMonitoring: true,
  });

  // Log Ingestion & Terminal Flow State
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>("");
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [customLogText, setCustomLogText] = useState("");
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [successReportSummary, setSuccessReportSummary] = useState<any>({
    message: "",
    threatsCount: 0,
  });

  // App Loading Skeletons
  const [isLoading, setIsLoading] = useState(true);

  // Configuration Handshake State
  const [testHandshakeStatus, setTestHandshakeStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [testHandshakeMsg, setTestHandshakeMsg] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);

  // Collapsible Sidebar & Click Toggling State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditSearch, setAuditSearch] = useState("");

  // Dashboard Alerts Sorting & Filtering State
  const [dashFilterColumn, setDashFilterColumn] = useState<string>("all");
  const [dashFilterQuery, setDashFilterQuery] = useState<string>("");
  const [dashSortColumn, setDashSortColumn] = useState<string>("timestamp");
  const [dashSortDirection, setDashSortDirection] = useState<"asc" | "desc">("desc");

  // Threat Hub Table Sorting & Filtering State
  const [threatFilterColumn, setThreatFilterColumn] = useState<string>("all");
  const [threatFilterQuery, setThreatFilterQuery] = useState<string>("");
  const [threatSortColumn, setThreatSortColumn] = useState<string>("id");
  const [threatSortDirection, setThreatSortDirection] = useState<"asc" | "desc">("asc");

  // Filter & Search inside Threat Hub
  const [threatSearch, setThreatSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<"All" | "Critical" | "Warning" | "Safe">("All");

  // In-app Global Toasts
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Fetch initial system state and set up real-time polling
  useEffect(() => {
    fetchDashboardState();
    fetchConfigState();
    fetchAuditLogs();

    // Poll the backend every 4 seconds to simulate real-time live data updates
    const pollInterval = setInterval(() => {
      fetchDashboardState(true);
      fetchAuditLogs(true);
    }, 4000);

    return () => clearInterval(pollInterval);
  }, []);

  const triggerToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const fetchDashboardState = async (isSilent = false) => {
    try {
      if (!isSilent) setIsLoading(true);
      const res = await fetch("/api/dashboard");
      const data = await res.json();
      setDashboardData(data);
      setThreats(data.alerts);
      
      // Prevent resetting the user's active inspection focal point during polling
      if (data.alerts && data.alerts.length > 0) {
        setSelectedThreat((prev) => {
          if (!prev) return data.alerts[0];
          // Find updated details if same threat is still present
          const currentMatch = data.alerts.find((t: any) => t.id === prev.id);
          return currentMatch || data.alerts[0];
        });
      }
    } catch (err) {
      console.error("Error fetching state:", err);
      if (!isSilent) triggerToast("Error connecting to SOC API backend.", "error");
    } finally {
      if (!isSilent) setIsLoading(false);
    }
  };

  const fetchAuditLogs = async (isSilent = false) => {
    try {
      const res = await fetch("/api/audit-logs");
      const data = await res.json();
      setAuditLogs(data);
    } catch (err) {
      console.error("Error fetching audit logs:", err);
    }
  };

  const fetchConfigState = async () => {
    try {
      const res = await fetch("/api/settings");
      const data = await res.json();
      setConfig(data);
    } catch (err) {
      console.error("Error loading config:", err);
    }
  };

  // Drag and Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      readAndProcessLogFile(file);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      readAndProcessLogFile(e.target.files[0]);
    }
  };

  const readAndProcessLogFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCustomLogText(text);
      triggerTerminalFlow(text, file.name);
    };
    reader.readAsText(file);
  };

  // Fast typing simulator inside Processing Terminal
  const triggerTerminalFlow = async (rawLogs: string, fileName: string) => {
    setIsProcessing(true);
    setUploadProgress(5);
    setTerminalLines([]);

    const log = (msg: string) => {
      setTerminalLines((prev) => [...prev, msg]);
    };

    const stages = [
      { text: "Reading File Buffer", progress: 15, terminal: `[INFO] Loading local log segment: "${fileName}"...` },
      { text: "Cleaning Logs", progress: 30, terminal: `[INFO] Standardizing fields & parsing ISO-8601 timestamps.` },
      { text: "Vector Processing", progress: 50, terminal: `[INFO] Running local vectorized token inspection... Detected ${rawLogs.split("\n").length} frames.` },
      { text: "AI Classification", progress: 75, terminal: `[INFO] Packaging context window and calling Gemini AI Studio analysis API...` },
      { text: "Threat Scoring", progress: 90, terminal: `[SUCCESS] Gemini engine classified security vectors successfully.` },
      { text: "Report Generation", progress: 100, terminal: `[SUCCESS] Complete forensic threat audit compiled & indexed.` },
    ];

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      setProcessingStage(stage.text);
      log(stage.terminal);
      setUploadProgress(stage.progress);
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    // Call REST endpoint to analyze log
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logContent: rawLogs,
          customApiKey: config.apiKey,
        }),
      });
      const data = await res.json();

      if (data.success) {
        setSuccessReportSummary({
          message: data.message,
          threatsCount: data.newThreatsCount,
        });
        setIsSuccessModalOpen(true);
        // Refresh live data
        await fetchDashboardState();
      } else {
        triggerToast(data.message || "Threat classification failed.", "error");
      }
    } catch (err: any) {
      triggerToast("Failed to route threat packets: " + err.message, "error");
    } finally {
      setIsProcessing(false);
    }
  };

  // Presets for easy demonstration
  const sampleTemplates = [
    {
      name: "SSH Auth Brute Force logs",
      desc: "5 failed passwords under a minute",
      content: `Jul 01 18:00:01 gateway sshd[2198]: Failed password for root from 192.168.1.45 port 49812 ssh2
Jul 01 18:00:02 gateway sshd[2198]: Failed password for root from 192.168.1.45 port 49814 ssh2
Jul 01 18:00:03 gateway sshd[2198]: Failed password for root from 192.168.1.45 port 49816 ssh2
Jul 01 18:00:04 gateway sshd[2198]: Failed password for admin from 192.168.1.45 port 49818 ssh2
Jul 01 18:00:05 gateway sshd[2198]: Failed password for root from 192.168.1.45 port 49820 ssh2`,
    },
    {
      name: "SQL Injection query scans",
      desc: "Web requests with UNION SELECT syntax",
      content: `10.0.0.18 - - [01/Jul/2026:18:01:42 +0000] "GET /api/users?search=admin'%20UNION%20SELECT%20username,password%20FROM%20users-- HTTP/1.1" 500 244
10.0.0.18 - - [01/Jul/2026:18:01:45 +0000] "GET /api/items?id=1%20UNION%20SELECT%20null,null,version()-- HTTP/1.1" 200 1192`,
    },
    {
      name: "Malicious Web Shell upload",
      desc: "PHP script calling RCE system commands",
      content: `203.44.10.8 - - [01/Jul/2026:18:05:27 +0000] "POST /uploads/avatars/cmd.php HTTP/1.1" 200 1024 "<?php system($_GET['cmd']); ?>"`
    },
  ];

  // Testing the connection to Gemini AI Studio
  const handleTestHandshake = async () => {
    setTestHandshakeStatus("loading");
    setTestHandshakeMsg("Initiating model handshake. Please wait...");

    try {
      const res = await fetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: config.apiKey }),
      });
      const data = await res.json();

      if (data.success) {
        setTestHandshakeStatus("success");
        setTestHandshakeMsg(data.message);
        triggerToast("AI Handshake verified!", "success");
      } else {
        setTestHandshakeStatus("error");
        setTestHandshakeMsg(data.message);
        triggerToast("Handshake verification failed.", "error");
      }
    } catch (err: any) {
      setTestHandshakeStatus("error");
      setTestHandshakeMsg("Handshake failed to compile: " + err.message);
      triggerToast("Connection handshake error.", "error");
    }
  };

  // Saving settings
  const handleSaveSettings = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (data.success) {
        triggerToast("AI configuration applied successfully.");
      }
    } catch (e: any) {
      triggerToast("Failed to save: " + e.message, "error");
    }
  };

  // Toggle checklist mitigations
  const toggleMitigation = async (threatId: string, idx: number) => {
    const threat = threats.find((t) => t.id === threatId);
    if (!threat) return;

    const copyMitigations = [...threat.mitigations];
    copyMitigations[idx] = {
      ...copyMitigations[idx],
      completed: !copyMitigations[idx].completed,
    };

    // Auto contain if all completed
    const allCompleted = copyMitigations.every((m) => m.completed);
    const newStatus: "Active" | "Contained" | "Monitoring" = allCompleted ? "Contained" : threat.status;

    // Optimistically update local state immediately
    const updatedThreats = threats.map((t) => {
      if (t.id === threatId) {
        return { ...t, mitigations: copyMitigations, status: newStatus };
      }
      return t;
    });

    setThreats(updatedThreats);
    if (selectedThreat && selectedThreat.id === threatId) {
      setSelectedThreat(updatedThreats.find((t) => t.id === threatId) || null);
    }

    try {
      const res = await fetch(`/api/threats/${threatId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mitigations: copyMitigations, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        // Silently sync the stats and logs with the backend
        fetchDashboardState(true);
        fetchAuditLogs(true);
        if (newStatus === "Contained" && threat.status !== "Contained") {
          triggerToast("Threat containment achieved!", "success");
        } else {
          triggerToast("Mitigation task state synced.", "success");
        }
      }
    } catch (e: any) {
      triggerToast("Failed to sync mitigation step: " + e.message, "error");
    }
  };

  // Mark threat as Contained manually
  const handleContainThreat = async (threatId: string) => {
    const threat = threats.find((t) => t.id === threatId);
    if (!threat) return;

    // Optimistically update status to Contained locally
    const updatedThreats = threats.map((t) => {
      if (t.id === threatId) {
        return { ...t, status: "Contained" as const };
      }
      return t;
    });

    setThreats(updatedThreats);
    if (selectedThreat && selectedThreat.id === threatId) {
      setSelectedThreat(updatedThreats.find((t) => t.id === threatId) || null);
    }

    try {
      const res = await fetch(`/api/threats/${threatId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Contained" }),
      });
      const data = await res.json();
      if (data.success) {
        fetchDashboardState(true);
        fetchAuditLogs(true);
        triggerToast("Threat status updated to contained.", "success");
      }
    } catch (e: any) {
      triggerToast("Failed to update status: " + e.message, "error");
    }
  };

  // Apply sorting and filtering to Dashboard Alerts
  const processedDashboardThreats = [...threats]
    .filter((t) => {
      const val = dashFilterQuery.toLowerCase().trim();
      if (!val) return true;

      if (dashFilterColumn === "all") {
        return (
          t.timestamp?.toLowerCase().includes(val) ||
          t.sourceIp?.toLowerCase().includes(val) ||
          t.attackVector?.toLowerCase().includes(val) ||
          t.severity?.toLowerCase().includes(val) ||
          t.status?.toLowerCase().includes(val)
        );
      } else if (dashFilterColumn === "timestamp") {
        return t.timestamp?.toLowerCase().includes(val);
      } else if (dashFilterColumn === "sourceIp") {
        return t.sourceIp?.toLowerCase().includes(val);
      } else if (dashFilterColumn === "attackVector") {
        return t.attackVector?.toLowerCase().includes(val);
      } else if (dashFilterColumn === "severity") {
        return t.severity?.toLowerCase().includes(val);
      } else if (dashFilterColumn === "status") {
        return t.status?.toLowerCase().includes(val);
      }
      return true;
    })
    .sort((a, b) => {
      let fieldA = a[dashSortColumn as keyof Threat] || "";
      let fieldB = b[dashSortColumn as keyof Threat] || "";

      if (typeof fieldA === "string") {
        return dashSortDirection === "asc"
          ? fieldA.localeCompare(fieldB as string)
          : (fieldB as string).localeCompare(fieldA);
      }
      return 0;
    });

  // Apply sorting and filtering to Threat Ledger (Threat Hub)
  const processedThreatLedger = [...threats]
    .filter((t) => {
      const val = (threatFilterQuery || threatSearch || globalSearch).toLowerCase().trim();
      
      const matchesSeverity = severityFilter === "All" || t.severity === severityFilter;
      if (!matchesSeverity) return false;

      if (!val) return true;

      if (threatFilterColumn === "all") {
        return (
          t.id?.toLowerCase().includes(val) ||
          t.sourceIp?.toLowerCase().includes(val) ||
          t.attackVector?.toLowerCase().includes(val) ||
          t.severity?.toLowerCase().includes(val) ||
          t.status?.toLowerCase().includes(val) ||
          t.timestamp?.toLowerCase().includes(val)
        );
      } else if (threatFilterColumn === "id") {
        return t.id?.toLowerCase().includes(val);
      } else if (threatFilterColumn === "sourceIp") {
        return t.sourceIp?.toLowerCase().includes(val);
      } else if (threatFilterColumn === "attackVector") {
        return t.attackVector?.toLowerCase().includes(val);
      } else if (threatFilterColumn === "severity") {
        return t.severity?.toLowerCase().includes(val);
      } else if (threatFilterColumn === "status") {
        return t.status?.toLowerCase().includes(val);
      } else if (threatFilterColumn === "timestamp") {
        return t.timestamp?.toLowerCase().includes(val);
      }
      return true;
    })
    .sort((a, b) => {
      let fieldA = a[threatSortColumn as keyof Threat] || "";
      let fieldB = b[threatSortColumn as keyof Threat] || "";

      if (threatSortColumn === "confidence") {
        const numA = parseFloat(String(fieldA).replace("%", "")) || 0;
        const numB = parseFloat(String(fieldB).replace("%", "")) || 0;
        return threatSortDirection === "asc" ? numA - numB : numB - numA;
      }

      if (typeof fieldA === "string") {
        return threatSortDirection === "asc"
          ? fieldA.localeCompare(fieldB as string)
          : (fieldB as string).localeCompare(fieldA);
      }
      return 0;
    });

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f8fafc] flex font-sans select-none antialiased">
      
      {/* Toast Notification Element */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-[4px] border shadow-2xl ${
              toast.type === "error"
                ? "bg-[#0b0f19] border-red-500/20 text-red-200"
                : toast.type === "info"
                ? "bg-[#0b0f19] border-white/10 text-white/90"
                : "bg-[#0b0f19] border-emerald-500/20 text-emerald-200"
            }`}
          >
            {toast.type === "error" ? (
              <AlertTriangle className="w-5 h-5 text-red-400 animate-pulse" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-[#00d2ff]" />
            )}
            <span className="text-xs font-semibold tracking-wide font-display">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Dialog Modal after Scan */}
      <AnimatePresence>
        {isSuccessModalOpen && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0b0f19] border border-white/10 p-6 max-w-md w-full rounded-[4px] shadow-2xl relative"
            >
              <div className="flex items-center gap-3 text-[#00d2ff] mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                <h3 className="text-lg font-bold tracking-wider font-display uppercase">Ingestion Complete</h3>
              </div>
              <p className="text-sm text-slate-300 mb-6 leading-relaxed">
                {successReportSummary.message}
                <br />
                <span className="text-xs text-[#00d2ff] font-semibold mt-2 block">
                  {successReportSummary.threatsCount} live anomalies extracted and committed to threat ledger.
                </span>
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => {
                    setIsSuccessModalOpen(false);
                    setActiveTab("threats");
                  }}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#00d2ff] text-slate-950 hover:bg-[#00d2ff]/80 transition-colors duration-200 rounded-[4px] flex items-center gap-2"
                >
                  Inspect Threats <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsSuccessModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold uppercase tracking-wider border border-white/10 text-slate-300 hover:text-slate-100 rounded-[4px]"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Left Sidebar Layout */}
      <aside className={`${isSidebarCollapsed ? "w-18" : "w-60"} h-screen sticky top-0 bg-[#0b0f19] border-r border-white/10 shrink-0 flex-col justify-between hidden md:flex transition-all duration-300 relative z-30`}>
        <div>
          {/* Logo Brand top */}
          <div
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-5 flex items-center gap-3 cursor-pointer hover:bg-white/[0.02] transition-colors select-none"
            title={isSidebarCollapsed ? "Expand Sidebar (Click Logo)" : "Collapse Sidebar (Click Logo)"}
          >
            <div className="w-8 h-8 bg-[#00d2ff] rounded-[4px] flex items-center justify-center shrink-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
            </div>
            {!isSidebarCollapsed && (
              <div className="overflow-hidden whitespace-nowrap animate-[fadeIn_0.2s_ease-out]">
                <span className="font-bold text-xs tracking-tight block text-white font-display">NEXUS AI SECURITY</span>
                <span className="text-[9px] tracking-widest text-[#00d2ff]/80 font-mono block">SOC ENGINE v2.5</span>
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 px-2.5 space-y-1 mt-4">
            {[
              { id: "dashboard", label: "Overview Dashboard", icon: Activity },
              { id: "ingestion", label: "Log Ingestion & Scan", icon: TerminalIcon },
              { id: "threats", label: "Threat Analysis Hub", icon: Shield },
              { id: "settings", label: "System Configuration", icon: Settings },
            ].map((tab) => {
              const IconComp = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    setGlobalSearch("");
                  }}
                  title={isSidebarCollapsed ? tab.label : undefined}
                  className={`w-full flex items-center ${isSidebarCollapsed ? "justify-center px-0 py-3" : "gap-3 px-4 py-3"} rounded-[4px] transition-all text-left group cursor-pointer ${
                    isActive
                      ? "bg-[#00d2ff]/10 text-[#00d2ff] border-l-2 border-[#00d2ff] font-medium"
                      : "text-white/50 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <IconComp className={`w-4.5 h-4.5 transition-transform duration-200 group-hover:scale-105 ${isActive ? "text-[#00d2ff]" : "text-white/40"}`} />
                  {!isSidebarCollapsed && (
                    <span className="text-xs font-semibold tracking-wider font-display uppercase whitespace-nowrap overflow-hidden text-ellipsis">{tab.label}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info block */}
        <div className="p-3 border-t border-white/5">
          <div className={`p-2.5 bg-white/5 rounded-[4px] flex items-center ${isSidebarCollapsed ? "justify-center" : "justify-between gap-3"}`}>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#00d2ff] to-cyan-800 flex-shrink-0 animate-pulse" />
              {!isSidebarCollapsed && (
                <div className="overflow-hidden whitespace-nowrap">
                  <p className="text-xs font-semibold text-white">SOC Admin</p>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-mono">Tier III Engineer</p>
                </div>
              )}
            </div>
            {!isSidebarCollapsed && (
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/80" onClick={() => setMobileMenuOpen(false)} />
            
            {/* Sidebar drawer body */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.25 }}
              className="relative w-64 bg-[#0b0f19] border-r border-white/10 flex-col justify-between flex z-50 h-full p-4"
            >
              <div>
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#00d2ff] rounded-[4px] flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#09090b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>
                    </div>
                    <span className="text-xs font-bold uppercase tracking-widest text-white font-display">Nexus AI SOC</span>
                  </div>
                  <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 hover:text-slate-200">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {[
                    { id: "dashboard", label: "Overview Dashboard", icon: Activity },
                    { id: "ingestion", label: "Log Ingestion & Scan", icon: TerminalIcon },
                    { id: "threats", label: "Threat Analysis Hub", icon: Shield },
                    { id: "settings", label: "System Configuration", icon: Settings },
                  ].map((tab) => {
                    const IconComp = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id as any);
                          setMobileMenuOpen(false);
                          setGlobalSearch("");
                        }}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-[4px] text-left transition-colors cursor-pointer ${
                          isActive
                            ? "bg-[#00d2ff]/10 text-[#00d2ff] border-l-2 border-[#00d2ff]"
                            : "text-white/50 hover:bg-white/5"
                        }`}
                      >
                        <IconComp className="w-4.5 h-4.5 text-white/40" />
                        <span className="text-xs font-semibold tracking-wider uppercase">{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Status block */}
              <div className="p-3 bg-white/5 rounded-[4px] flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
                <span className="text-[10px] font-bold text-[#10b981] tracking-widest uppercase">Online</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Panel Frame */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Sticky Top Header Navigation bar */}
        <header className="h-16 border-b border-white/10 bg-[#09090b]/80 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-20">
          
          <div className="flex items-center gap-4">
            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 text-slate-400 hover:text-slate-200 border border-white/10 rounded-[4px] hover:bg-white/5"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumb navigation labels */}
            <div className="flex items-center gap-4 text-sm text-white/40 uppercase">
              <span>NEXUS SECURITY AI</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
              <span className="text-white/80 font-medium">
                {activeTab === "dashboard" && "OVERVIEW"}
                {activeTab === "ingestion" && "LOG INGESTION & SCAN"}
                {activeTab === "threats" && "THREAT ANALYSIS"}
                {activeTab === "settings" && "SYSTEM CONFIGURATION"}
              </span>
            </div>
          </div>

          {/* Search, Notifications & Status indicators */}
          <div className="flex items-center gap-6">
            
            {/* Log Search input */}
            <div className="relative max-w-xs w-48 sm:w-64 hidden sm:block">
              <input
                type="text"
                placeholder="Search network logs..."
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  // Auto redirect to threat ledger if user starts searching
                  if (activeTab !== "threats" && activeTab !== "dashboard") {
                    setActiveTab("threats");
                  }
                }}
                className="bg-white/5 border border-white/10 rounded-[4px] px-10 py-1.5 text-xs w-64 focus:outline-none focus:border-[#00d2ff]/50 transition-colors placeholder:text-white/20 text-[#f8fafc]"
              />
              <svg className="absolute left-3 top-2.5 text-white/30" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/></svg>
            </div>

            {/* Notification drop indicator */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationDropdown(!showNotificationDropdown)}
                className="w-8 h-8 rounded-[4px] border border-white/10 flex items-center justify-center relative hover:bg-white/5 transition-colors cursor-pointer text-white/80"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-[#ef4444] rounded-full border-2 border-[#09090b] flex items-center justify-center text-[8px] font-bold text-white">3</span>
              </button>

              <AnimatePresence>
                {showNotificationDropdown && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowNotificationDropdown(false)} />
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-72 bg-[#0b0f19] border border-white/10 rounded-[4px] shadow-2xl p-4 z-40 space-y-3"
                    >
                      <h4 className="text-xs font-bold tracking-wider text-[#00d2ff] uppercase font-display border-b border-white/5 pb-2 flex items-center justify-between">
                        <span>SOC ALERTS</span>
                        <span className="text-[9px] font-mono bg-red-950/50 text-red-400 px-1.5 py-0.5 rounded-[4px]">ACTIVE</span>
                      </h4>
                      <div className="space-y-2 divide-y divide-white/5 max-h-60 overflow-y-auto">
                        {notifications.map((notif, idx) => (
                          <div key={idx} className="pt-2 first:pt-0 text-[11px] text-white/70 leading-normal font-mono flex items-start gap-2">
                            <span className="text-[#00d2ff] shrink-0">▸</span>
                            <span>{notif}</span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => {
                          setNotifications([]);
                          setShowNotificationDropdown(false);
                        }}
                        className="w-full py-1.5 text-[10px] font-bold text-center uppercase tracking-widest border border-white/10 text-white/50 hover:text-white rounded-[4px] cursor-pointer"
                      >
                        Acknowledge All
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* System Health Pulse Indicator */}
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div>
              <span className="text-[10px] font-bold text-[#10b981] tracking-widest uppercase">Online</span>
            </div>

          </div>
        </header>

        {/* Dynamic Pages Container wrapper */}
        <main className="flex-1 p-8 space-y-6">

          {/* PAGE 1: OVERVIEW DASHBOARD */}
          {activeTab === "dashboard" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Dashboard Intro Title */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-white uppercase">
                    Overview Dashboard
                  </h2>
                  <p className="text-[10px] text-white/30 mt-0.5">
                    Continuous heuristic audit of container assets and gateway request loops.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      fetchDashboardState();
                      triggerToast("Handshake re-synced. Metrics updated.");
                    }}
                    className="px-3 py-1.5 text-[10px] font-bold border border-white/10 hover:bg-white/5 text-white/80 uppercase tracking-widest rounded-[4px] flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Synchronize Logs
                  </button>
                </div>
              </div>

              {/* Top Row Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                
                {/* Metric Card 1 */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 opacity-10 text-white">
                    <Database className="w-12 h-12" />
                  </div>
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Total Logs Processed</p>
                  <p className="text-2xl font-bold mt-1 tracking-tight text-white font-sans">
                    {isLoading ? (
                      <span className="inline-block w-24 h-6 bg-white/5 animate-pulse rounded-[4px]" />
                    ) : (
                      dashboardData?.metrics.totalLogsProcessed.toLocaleString() || "2,847,194"
                    )}
                  </p>
                  <p className="text-[10px] text-[#10b981] font-medium mt-2">
                    +14.2% <span className="text-white/20 ml-1">from yesterday</span>
                  </p>
                </div>

                {/* Metric Card 2 */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] relative overflow-hidden">
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">AI Threat Detection Rate</p>
                  <p className="text-2xl font-bold mt-1 tracking-tight text-white font-sans">
                    {isLoading ? (
                      <span className="inline-block w-16 h-6 bg-white/5 animate-pulse rounded-[4px]" />
                    ) : (
                      dashboardData?.metrics.aiThreatRate || "8.74%"
                    )}
                  </p>
                  <p className="text-[10px] text-white/50 font-medium mt-2">
                    {isLoading ? "Loading..." : "249,105"} <span className="text-white/20 ml-1">anomalies tracked</span>
                  </p>
                </div>

                {/* Metric Card 3 */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] relative overflow-hidden border-b-2 border-b-[#ef4444]">
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Critical Incidents</p>
                  <p className="text-2xl font-bold mt-1 tracking-tight text-[#ef4444] font-sans">
                    {isLoading ? (
                      <span className="inline-block w-12 h-6 bg-white/5 animate-pulse rounded-[4px]" />
                    ) : (
                      dashboardData?.metrics.criticalIncidents ?? "37"
                    )}
                  </p>
                  <div className="flex items-center gap-1 mt-2">
                    <span className="text-[8px] px-1.5 py-0.5 bg-[#ef4444]/20 text-[#ef4444] border border-[#ef4444]/30 rounded uppercase font-bold tracking-widest">Critical</span>
                    <span className="text-[10px] text-white/20 ml-1">Requires action</span>
                  </div>
                </div>

                {/* Metric Card 4 */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] relative overflow-hidden">
                  <p className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">AI Studio Latency</p>
                  <p className="text-2xl font-bold mt-1 tracking-tight text-white font-sans">
                    {isLoading ? (
                      <span className="inline-block w-16 h-6 bg-white/5 animate-pulse rounded-[4px]" />
                    ) : (
                      dashboardData?.metrics.aiStudioLatency || "432 ms"
                    )}
                  </p>
                  <p className="text-[10px] text-[#10b981] font-medium mt-2">
                    HEALTHY <span className="text-white/20 ml-1">region: us-east-1</span>
                  </p>
                </div>

              </div>

              {/* Area & Donut Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-8">
                  {isLoading ? (
                    <div className="w-full h-[320px] bg-[#0b0f19] border border-white/10 rounded-[4px] animate-pulse" />
                  ) : (
                    <LogIngestionAreaChart data={dashboardData?.timelineData || []} />
                  )}
                </div>
                <div className="lg:col-span-4">
                  {isLoading ? (
                    <div className="w-full h-[320px] bg-[#0b0f19] border border-white/10 rounded-[4px] animate-pulse" />
                  ) : (
                    <ThreatDonutChart data={dashboardData?.threatDistribution || []} />
                  )}
                </div>
              </div>

              {/* Recent Alerts Feed Table */}
              <div className="bg-[#0b0f19] border border-white/10 rounded-[4px] flex flex-col flex-1">
                <div className="px-6 py-4 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-white">
                      Recent Critical Alerts
                    </h3>
                    <p className="text-[10px] text-white/30 mt-0.5">Click any header to sort, or use the query filter row below</p>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab("threats");
                      setGlobalSearch("");
                    }}
                    className="text-[10px] text-[#00d2ff] uppercase font-bold tracking-widest hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    View All Incidents <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Dashboard Query Filters */}
                <div className="px-6 py-3 bg-white/[0.01] border-b border-white/5 flex flex-wrap items-center gap-3">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-white/40 flex items-center gap-1.5 font-mono">
                    <Sliders className="w-3.5 h-3.5 text-[#00d2ff]" /> Filter Column:
                  </span>
                  <select
                    value={dashFilterColumn}
                    onChange={(e) => {
                      setDashFilterColumn(e.target.value);
                      setDashFilterQuery("");
                    }}
                    className="bg-[#0b0f19] border border-white/10 rounded-[4px] text-[10px] px-2.5 py-1 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 cursor-pointer font-mono"
                  >
                    <option value="all">ALL COLUMNS</option>
                    <option value="timestamp">TIMESTAMP</option>
                    <option value="sourceIp">SOURCE IP</option>
                    <option value="attackVector">THREAT TYPE</option>
                    <option value="severity">SEVERITY</option>
                    <option value="status">STATUS</option>
                  </select>

                  <div className="relative flex-1 min-w-[150px]">
                    <input
                      type="text"
                      placeholder={`Search by ${dashFilterColumn === "all" ? "any column" : dashFilterColumn}...`}
                      value={dashFilterQuery}
                      onChange={(e) => setDashFilterQuery(e.target.value)}
                      className="w-full bg-[#0b0f19]/80 border border-white/10 rounded-[4px] text-xs pl-8 pr-3 py-1 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 font-mono"
                    />
                    <Search className="w-3.5 h-3.5 text-white/30 absolute left-2.5 top-2" />
                  </div>

                  {dashFilterQuery && (
                    <button
                      onClick={() => setDashFilterQuery("")}
                      className="text-[10px] text-[#00d2ff] hover:text-white uppercase font-bold tracking-wider cursor-pointer font-mono"
                    >
                      [Clear Filter]
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto p-0">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-white/30 border-b border-white/5 uppercase text-[9px] tracking-widest select-none">
                        <th
                          onClick={() => {
                            if (dashSortColumn === "timestamp") {
                              setDashSortDirection(dashSortDirection === "asc" ? "desc" : "asc");
                            } else {
                              setDashSortColumn("timestamp");
                              setDashSortDirection("desc");
                            }
                          }}
                          className="px-6 py-3 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-1">
                            Timestamp
                            {dashSortColumn === "timestamp" ? (dashSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/10">↕</span>}
                          </div>
                        </th>
                        <th
                          onClick={() => {
                            if (dashSortColumn === "sourceIp") {
                              setDashSortDirection(dashSortDirection === "asc" ? "desc" : "asc");
                            } else {
                              setDashSortColumn("sourceIp");
                              setDashSortDirection("asc");
                            }
                          }}
                          className="px-6 py-3 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-1">
                            Source IP
                            {dashSortColumn === "sourceIp" ? (dashSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/10">↕</span>}
                          </div>
                        </th>
                        <th
                          onClick={() => {
                            if (dashSortColumn === "attackVector") {
                              setDashSortDirection(dashSortDirection === "asc" ? "desc" : "asc");
                            } else {
                              setDashSortColumn("attackVector");
                              setDashSortDirection("asc");
                            }
                          }}
                          className="px-6 py-3 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-1">
                            Threat Type
                            {dashSortColumn === "attackVector" ? (dashSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/10">↕</span>}
                          </div>
                        </th>
                        <th
                          onClick={() => {
                            if (dashSortColumn === "severity") {
                              setDashSortDirection(dashSortDirection === "asc" ? "desc" : "asc");
                            } else {
                              setDashSortColumn("severity");
                              setDashSortDirection("asc");
                            }
                          }}
                          className="px-6 py-3 font-semibold text-center cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center justify-center gap-1">
                            Severity
                            {dashSortColumn === "severity" ? (dashSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/10">↕</span>}
                          </div>
                        </th>
                        <th
                          onClick={() => {
                            if (dashSortColumn === "status") {
                              setDashSortDirection(dashSortDirection === "asc" ? "desc" : "asc");
                            } else {
                              setDashSortColumn("status");
                              setDashSortDirection("asc");
                            }
                          }}
                          className="px-6 py-3 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className="flex items-center gap-1">
                            Status
                            {dashSortColumn === "status" ? (dashSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/10">↕</span>}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {isLoading ? (
                        [1, 2, 3].map((n) => (
                          <tr key={n} className="animate-pulse">
                            <td className="px-6 py-3"><div className="h-4 bg-white/5 rounded-[4px] w-32" /></td>
                            <td className="px-6 py-3"><div className="h-4 bg-white/5 rounded-[4px] w-24" /></td>
                            <td className="px-6 py-3"><div className="h-4 bg-white/5 rounded-[4px] w-44" /></td>
                            <td className="px-6 py-3 text-center"><div className="h-4 bg-white/5 rounded-[4px] w-16 mx-auto" /></td>
                            <td className="px-6 py-3"><div className="h-4 bg-white/5 rounded-[4px] w-16" /></td>
                          </tr>
                        ))
                      ) : processedDashboardThreats.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-8 text-center text-white/30 font-mono text-xs">
                            No active critical threat vectors found matching filtered query.
                          </td>
                        </tr>
                      ) : (
                        processedDashboardThreats.slice(0, 5).map((threat) => (
                          <tr
                            key={threat.id}
                            onClick={() => {
                              setSelectedThreat(threat);
                              setActiveTab("threats");
                            }}
                            className="hover:bg-white/[0.02] transition-colors cursor-pointer"
                          >
                            <td className="px-6 py-3 font-mono text-[11px] text-white/60">{threat.timestamp}</td>
                            <td className="px-6 py-3 font-medium text-[#00d2ff]">{threat.sourceIp}</td>
                            <td className="px-6 py-3 text-white/80">{threat.attackVector}</td>
                            <td className="px-6 py-3 text-center">
                              <span
                                className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest ${
                                  threat.severity === "Critical"
                                    ? "bg-[#ef4444]/10 text-[#ef4444] border border-[#ef4444]/20"
                                    : "bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20"
                                }`}
                              >
                                {threat.severity}
                              </span>
                            </td>
                            <td className="px-6 py-3">
                              <div className="flex items-center gap-2 text-white/80">
                                <div className={`w-1.5 h-1.5 rounded-full ${
                                  threat.status === "Active" ? "bg-[#ef4444]" : "bg-[#00d2ff]"
                                }`} />
                                <span>{threat.status}</span>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </motion.div>
          )}

          {/* PAGE 2: LOG INGESTION & SCAN */}
          {activeTab === "ingestion" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="pb-4 border-b border-slate-900">
                <h2 className="text-xl font-bold tracking-wider text-slate-100 uppercase font-display">
                  Ingest Logs & Trace Vectors
                </h2>
                <p className="text-[10px] text-white/30 mt-0.5">
                  Inject raw ASCII packets from systems like Apache, SSHD, AuthD, and NGINX gateways.
                </p>
              </div>

              {!isProcessing ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* File Upload Zone - Cols 2 */}
                  <div className="lg:col-span-2 space-y-4">
                    
                    <div
                      onDragEnter={handleDrag}
                      onDragOver={handleDrag}
                      onDragLeave={handleDrag}
                      onDrop={handleDrop}
                      className={`h-72 border-2 border-dashed rounded-[4px] flex flex-col items-center justify-center p-6 text-center transition-colors relative overflow-hidden group cursor-pointer ${
                        dragActive
                          ? "border-[#00d2ff] bg-white/5"
                          : "border-white/10 hover:border-[#00d2ff]/40 hover:bg-white/[0.02]"
                      }`}
                    >
                      <div className="relative z-10 space-y-4">
                        <div className="w-16 h-16 rounded-full bg-[#09090b] border border-white/10 flex items-center justify-center mx-auto group-hover:scale-105 transition-transform duration-300">
                          <TerminalIcon className="w-8 h-8 text-[#00d2ff]" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            Drag & Drop Security Logs Here
                          </p>
                          <p className="text-[10px] text-white/30 mt-1 uppercase tracking-wider font-semibold">
                            Supports .txt, .log, and .csv logs up to 10MB
                          </p>
                        </div>
                        <div>
                          <label className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-white/5 border border-white/10 text-white/80 hover:text-white cursor-pointer transition-colors duration-200 rounded-[4px]">
                            Click to Browse File
                            <input
                              type="file"
                              className="hidden"
                              accept=".txt,.log,.csv"
                              onChange={handleFileInput}
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Quick ASCII Paste */}
                    <div className="bg-[#0b0f19] border border-white/10 rounded-[4px] p-5 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        Quick Raw Paste Console
                      </h3>
                      <textarea
                        value={customLogText}
                        onChange={(e) => setCustomLogText(e.target.value)}
                        placeholder="Paste arbitrary apache, nginx, or linux journalctl system log entries directly..."
                        className="w-full h-32 bg-white/5 border border-white/10 rounded-[4px] p-4 font-mono text-xs text-[#00d2ff] placeholder:text-white/20 focus:outline-none focus:border-[#00d2ff]/40 transition-colors"
                      />
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-white/30 font-mono">
                          Lines: {customLogText ? customLogText.split("\n").length : 0}
                        </span>
                        <button
                          disabled={!customLogText.trim()}
                          onClick={() => triggerTerminalFlow(customLogText, "pasted_buffer.log")}
                          className={`px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-[4px] flex items-center gap-2 cursor-pointer ${
                            customLogText.trim()
                              ? "bg-[#00d2ff] text-slate-950 hover:bg-[#00d2ff]/80"
                              : "bg-white/5 text-white/20 cursor-not-allowed"
                          }`}
                        >
                          <Play className="w-3.5 h-3.5" /> Analyze Paste Buffer
                        </button>
                      </div>
                    </div>

                  </div>

                  {/* Demonstration Sample Generators - Col 1 */}
                  <div className="bg-[#0b0f19] border border-white/10 rounded-[4px] p-5 space-y-4 h-fit">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-[#00d2ff]" />
                      Inject Demonstration Packets
                    </h3>
                    <p className="text-[10px] text-white/30 leading-normal">
                      Instantly populate the buffer with preset log blocks containing diagnostic intrusion vectors.
                    </p>

                    <div className="space-y-2">
                      {sampleTemplates.map((tmpl, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            setCustomLogText(tmpl.content);
                            triggerToast(`Sample "${tmpl.name}" injected. ready for audit.`);
                          }}
                          className="w-full p-3.5 bg-white/5 border border-white/10 rounded-[4px] hover:border-[#00d2ff]/40 text-left transition-colors flex flex-col group cursor-pointer"
                        >
                          <span className="text-xs font-semibold text-white group-hover:text-[#00d2ff] transition-colors font-mono">
                            {tmpl.name}
                          </span>
                          <span className="text-[10px] text-white/30 font-mono mt-1">
                            {tmpl.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              ) : (
                /* Animated Processing Terminal Screen */
                <div className="space-y-6 max-w-3xl mx-auto">
                  
                  {/* Processing Headers */}
                  <div className="bg-[#0b0f19] p-4 border border-white/10 rounded-[4px] flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <RefreshCw className="w-5 h-5 text-[#00d2ff] animate-spin" />
                      <div>
                        <h3 className="text-xs font-mono font-bold text-white uppercase">
                          AI PIPELINE ACTIVE: {processingStage}
                        </h3>
                        <p className="text-[10px] text-white/30 uppercase tracking-widest font-mono">Step progress indicators</p>
                      </div>
                    </div>
                    <span className="text-sm font-mono text-[#00d2ff] font-bold">{uploadProgress}%</span>
                  </div>

                  {/* Progress Line Bar */}
                  <div className="w-full bg-[#09090b] h-2 border border-white/10 rounded-full overflow-hidden">
                    <motion.div
                      className="bg-gradient-to-r from-blue-500 via-[#00d2ff] to-emerald-400 h-full"
                      initial={{ width: "0%" }}
                      animate={{ width: `${uploadProgress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>

                  {/* Terminal Log Console */}
                  <div className="bg-[#05070c] border border-white/10 rounded-[4px] p-4 font-mono text-xs h-80 overflow-y-auto space-y-2 text-slate-300 relative shadow-2xl">
                    <div className="absolute top-2 right-2 flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/80 animate-ping" />
                      <span className="text-[9px] text-[#00d2ff] font-bold">MON_LIVE</span>
                    </div>

                    <div className="text-white/30 select-none pb-2 border-b border-white/5 flex items-center justify-between text-[10px]">
                      <span>NEXUS NETWORK SECURITY LOG INTERPRETER [DEBUG CONSOLE]</span>
                      <span>LOCAL_SYS_HANDSHAKE_LIVE</span>
                    </div>

                    {terminalLines.map((line, idx) => {
                      const isSuccess = line.includes("[SUCCESS]");
                      const isError = line.includes("[ERROR]");
                      return (
                        <div
                          key={idx}
                          className={`font-mono text-[11px] leading-relaxed ${
                            isSuccess
                              ? "text-emerald-400 font-semibold"
                              : isError
                              ? "text-red-400 font-semibold"
                              : "text-[#00d2ff]"
                          }`}
                        >
                          <span className="text-slate-600 select-none mr-2">▸</span>
                          {line}
                        </div>
                      );
                    })}
                    <div className="text-emerald-400 font-semibold animate-pulse mt-3">
                      ▸ Connecting AI Model Handshakes...
                    </div>
                  </div>

                </div>
              )}

            </motion.div>
          )}

          {/* PAGE 3: THREAT ANALYSIS HUB */}
          {activeTab === "threats" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-white uppercase">
                    Threat Analysis Hub
                  </h2>
                  <p className="text-[10px] text-white/30 mt-0.5">
                    Forensic ledger of AI-classified intrusion vectors and auto-mitigation sequences.
                  </p>
                </div>

                {/* Filter and Query bar */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-48 sm:w-64">
                    <input
                      type="text"
                      placeholder="Search ledger by IP or type..."
                      value={threatSearch}
                      onChange={(e) => setThreatSearch(e.target.value)}
                      className="bg-white/5 border border-white/10 rounded-[4px] px-10 py-1.5 text-xs w-64 focus:outline-none focus:border-[#00d2ff]/40 transition-colors placeholder:text-white/20 text-[#f8fafc]"
                    />
                    <svg className="absolute left-3 top-2.5 text-white/30" xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" x2="16.65" y1="21" y2="16.65"/></svg>
                  </div>

                  <select
                    value={severityFilter}
                    onChange={(e: any) => setSeverityFilter(e.target.value)}
                    className="bg-white/5 border border-white/10 text-xs text-white/80 px-3 py-1.5 rounded-[4px] focus:outline-none focus:border-[#00d2ff]/40 cursor-pointer font-mono"
                  >
                    <option value="All" className="bg-[#0b0f19]">ALL SEVERITY</option>
                    <option value="Critical" className="bg-[#0b0f19]">CRITICAL ONLY</option>
                    <option value="Warning" className="bg-[#0b0f19]">WARNING ONLY</option>
                    <option value="Safe" className="bg-[#0b0f19]">SAFE ONLY</option>
                  </select>
                </div>
              </div>

              {/* Two-Column Threat Ledger Hub Layout */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                
                {/* Column Left: Threat Ledger List - Span 7 */}
                <div className="xl:col-span-7 bg-[#0b0f19] border border-white/10 rounded-[4px] p-5 overflow-hidden space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/5 pb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Security Threat Registry ({processedThreatLedger.length} entries matches)
                    </h3>
                    <span className="text-[10px] text-white/30 font-mono">Click headers to sort</span>
                  </div>

                  {/* Advanced Multi-Filter controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white/[0.01] border border-white/5 rounded-[4px]">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-white/40 font-mono whitespace-nowrap">Filter Target:</span>
                      <select
                        value={threatFilterColumn}
                        onChange={(e) => {
                          setThreatFilterColumn(e.target.value);
                          setThreatFilterQuery("");
                        }}
                        className="bg-[#0b0f19] border border-white/10 rounded-[4px] text-[10px] px-2 py-1 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 cursor-pointer w-full font-mono"
                      >
                        <option value="all">ALL FIELDS</option>
                        <option value="id">ID</option>
                        <option value="sourceIp">SOURCE IP</option>
                        <option value="attackVector">THREAT TYPE</option>
                        <option value="severity">SEVERITY</option>
                        <option value="status">STATUS</option>
                        <option value="timestamp">TIMESTAMP</option>
                      </select>
                    </div>

                    <div className="relative flex items-center">
                      <input
                        type="text"
                        placeholder={`Filter target by ${threatFilterColumn}...`}
                        value={threatFilterQuery}
                        onChange={(e) => setThreatFilterQuery(e.target.value)}
                        className="w-full bg-[#0b0f19] border border-white/10 rounded-[4px] text-xs pl-8 pr-3 py-1 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 font-mono"
                      />
                      <Search className="w-3.5 h-3.5 text-white/30 absolute left-2.5" />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs font-mono">
                      <thead>
                        <tr className="text-white/30 border-b border-white/5 uppercase text-[9px] tracking-widest select-none">
                          <th
                            onClick={() => {
                              if (threatSortColumn === "id") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("id");
                                setThreatSortDirection("asc");
                              }
                            }}
                            className="py-2.5 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-1">
                              ID
                              {threatSortColumn === "id" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                          <th
                            onClick={() => {
                              if (threatSortColumn === "sourceIp") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("sourceIp");
                                setThreatSortDirection("asc");
                              }
                            }}
                            className="py-2.5 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-1">
                              IP Address
                              {threatSortColumn === "sourceIp" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                          <th
                            onClick={() => {
                              if (threatSortColumn === "attackVector") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("attackVector");
                                setThreatSortDirection("asc");
                              }
                            }}
                            className="py-2.5 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-1">
                              Intrusion Class
                              {threatSortColumn === "attackVector" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                          <th
                            onClick={() => {
                              if (threatSortColumn === "severity") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("severity");
                                setThreatSortDirection("asc");
                              }
                            }}
                            className="py-2.5 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-1">
                              Severity
                              {threatSortColumn === "severity" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                          <th
                            onClick={() => {
                              if (threatSortColumn === "status") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("status");
                                setThreatSortDirection("asc");
                              }
                            }}
                            className="py-2.5 font-semibold cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-1">
                              Status
                              {threatSortColumn === "status" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                          <th
                            onClick={() => {
                              if (threatSortColumn === "confidence") {
                                setThreatSortDirection(threatSortDirection === "asc" ? "desc" : "asc");
                              } else {
                                setThreatSortColumn("confidence");
                                setThreatSortDirection("desc");
                              }
                            }}
                            className="py-2.5 font-semibold text-right cursor-pointer hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center justify-end gap-1">
                              Trust
                              {threatSortColumn === "confidence" ? (threatSortDirection === "asc" ? "▲" : "▼") : <span className="text-white/15">↕</span>}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {processedThreatLedger.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-white/30 font-mono text-[11px]">
                              No anomalies or signatures match the filtered constraints.
                            </td>
                          </tr>
                        ) : (
                          processedThreatLedger.map((threat) => {
                            const isSelected = selectedThreat?.id === threat.id;
                            return (
                              <tr
                                key={threat.id}
                                onClick={() => setSelectedThreat(threat)}
                                className={`hover:bg-white/[0.02] cursor-pointer transition-colors ${
                                  isSelected ? "bg-white/5 border-r-2 border-[#00d2ff]" : ""
                                }`}
                              >
                                <td className="py-3 text-white/40">{threat.id}</td>
                                <td className="py-3 text-[#00d2ff] font-bold">{threat.sourceIp}</td>
                                <td className="py-3 text-white/80 font-medium">{threat.attackVector}</td>
                                <td className="py-3">
                                  <span
                                    className={`px-1.5 py-0.5 rounded-[4px] font-semibold text-[9px] uppercase border ${
                                      threat.severity === "Critical"
                                        ? "bg-[#ef4444]/10 text-[#ef4444] border-[#ef4444]/20"
                                        : threat.severity === "Warning"
                                        ? "bg-[#f59e0b]/10 text-[#f59e0b] border-[#f59e0b]/20"
                                        : "bg-[#10b981]/10 text-[#10b981] border-[#10b981]/20"
                                    }`}
                                  >
                                    {threat.severity}
                                  </span>
                                </td>
                                <td className="py-3">
                                  <span className={`text-[10px] ${threat.status === "Contained" ? "text-emerald-400 font-bold" : "text-red-400"}`}>
                                    {threat.status}
                                  </span>
                                </td>
                                <td className="py-3 text-right text-[#00d2ff] font-bold">{threat.confidence}</td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Column Right: AI Inspector Panel - Span 5 */}
                <div className="xl:col-span-5 space-y-4">
                  {selectedThreat ? (
                    <div className="bg-[#0b0f19] border border-white/10 rounded-[4px] p-5 relative overflow-hidden group">
                      <div className="absolute top-4 right-4">
                        <Cpu className="w-5 h-5 text-[#00d2ff] animate-pulse" />
                      </div>

                      <div className="border-b border-white/5 pb-3 mb-4 flex items-center justify-between gap-4">
                        <div>
                          <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest font-bold block">AI FORENSIC ANALYSIS REPORT</span>
                          <div className="flex items-center gap-2 mt-1">
                            <h3 className="text-sm font-bold tracking-wider text-white uppercase font-display">
                              IP {selectedThreat.sourceIp}
                            </h3>
                            <span className="text-xs text-[#00d2ff] font-mono">({selectedThreat.id})</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-[4px] text-[9px] font-bold uppercase tracking-wider border ${
                            selectedThreat.status === "Contained" 
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                              : "bg-red-500/10 text-red-400 border-red-500/20 animate-pulse"
                          }`}>
                            {selectedThreat.status}
                          </span>
                          {selectedThreat.status !== "Contained" && (
                            <button
                              onClick={() => handleContainThreat(selectedThreat.id)}
                              className="px-2.5 py-1 bg-red-500 hover:bg-red-600 text-white text-[9px] font-bold uppercase tracking-wider rounded-[4px] transition-colors cursor-pointer"
                              title="Instantly mark this threat vector as Contained"
                            >
                              Contain
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Diagnostic summary of threat */}
                      <div className="space-y-4 text-xs">
                        
                        {/* Summary Narrative Section */}
                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#00d2ff]/80 font-mono">
                            Narrative Summary
                          </h4>
                          <div className="bg-white/5 p-3.5 rounded-[4px] border border-white/10 leading-relaxed text-white/80">
                            <ReactMarkdown>{selectedThreat.summary}</ReactMarkdown>
                          </div>
                        </div>

                        {/* Raw Log Line Snippet block */}
                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#00d2ff]/80 font-mono">
                            Diagnostic Raw Log Snippet
                          </h4>
                          <pre className="bg-[#05070c] p-3 rounded-[4px] border border-white/5 text-[10px] text-white/50 font-mono whitespace-pre-wrap leading-normal">
                            {selectedThreat.rawSnippet}
                          </pre>
                        </div>

                        {/* Risk Assessment & Mapping Grid */}
                        <div className="space-y-1.5">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#00d2ff]/80 font-mono">
                            Risk Profiles & MITRE ATT&CK Mapping
                          </h4>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="bg-white/5 p-3 rounded-[4px] border border-white/10">
                              <span className="text-[9px] text-white/40 uppercase font-mono">MITRE Technique</span>
                              <span className="text-[11px] font-semibold text-white block font-mono mt-0.5">
                                {selectedThreat.riskAssessment.mitre}
                              </span>
                            </div>
                            <div className="bg-white/5 p-3 rounded-[4px] border border-white/10">
                              <span className="text-[9px] text-white/40 uppercase font-mono">Affected Service</span>
                              <span className="text-[11px] font-semibold text-white block font-mono mt-0.5">
                                {selectedThreat.riskAssessment.service}
                              </span>
                            </div>
                            <div className="bg-white/5 p-3 rounded-[4px] border border-white/10">
                              <span className="text-[9px] text-white/40 uppercase font-mono">Threat Category</span>
                              <span className="text-[11px] font-semibold text-white block font-mono mt-0.5">
                                {selectedThreat.riskAssessment.category}
                              </span>
                            </div>
                            <div className="bg-white/5 p-3 rounded-[4px] border border-white/10">
                              <span className="text-[9px] text-white/40 uppercase font-mono">AI Extraction Trust</span>
                              <span className="text-[11px] font-bold text-emerald-400 block font-mono mt-0.5">
                                {selectedThreat.confidence} Confidence
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Mitigation Interactive Checklist */}
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-bold uppercase tracking-widest text-[#00d2ff]/80 font-mono">
                            Firewall Mitigation Checklist
                          </h4>
                          
                          <div className="space-y-1">
                            {selectedThreat.mitigations.map((mit, index) => (
                              <button
                                key={index}
                                onClick={() => toggleMitigation(selectedThreat.id, index)}
                                className="w-full flex items-start gap-2.5 p-2 bg-white/5 border border-white/10 hover:border-[#00d2ff]/20 text-left rounded-[4px] transition-colors text-[11px] group font-mono cursor-pointer"
                              >
                                <div className={`w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                                  mit.completed
                                    ? "bg-emerald-500 border-emerald-500 text-slate-950"
                                    : "border-white/20 bg-white/5 text-transparent group-hover:border-white/30"
                                }`}>
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </div>
                                <span className={`${mit.completed ? "line-through text-white/30 font-medium" : "text-white/80"}`}>
                                  {mit.label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>

                      </div>

                    </div>
                  ) : (
                    <div className="bg-[#0b0f19] border border-white/10 p-8 rounded-[4px] text-center">
                      <p className="text-xs text-white/30 font-mono uppercase">No threat record selected for inspection.</p>
                    </div>
                  )}
                </div>

              </div>
            </motion.div>
          )}

          {/* PAGE 4: SYSTEM CONFIGURATION */}
          {activeTab === "settings" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6 max-w-4xl"
            >
              <div className="pb-4 border-b border-white/10">
                <h2 className="text-sm font-semibold tracking-tight text-white uppercase">
                  System Configuration
                </h2>
                <p className="text-[10px] text-white/30 mt-0.5">
                  Adjust parameter bounds for local heuristical analyzers and set up Google AI Studio keys.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left Panel: Gemini Settings */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] space-y-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/5 pb-2 flex items-center gap-2">
                    <Cpu className="w-4.5 h-4.5 text-[#00d2ff]" />
                    Google AI Studio Connection
                  </h3>

                  {/* API Key */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 block">
                      Google AI Studio API Key
                    </label>
                    <div className="relative">
                      <input
                        type={showApiKey ? "text" : "password"}
                        value={config.apiKey}
                        onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                        placeholder="Paste your GEMINI_API_KEY from AI Studio..."
                        className="w-full bg-white/5 border border-white/10 rounded-[4px] text-xs px-3 py-2.5 text-white placeholder:text-white/20 focus:outline-none focus:border-[#00d2ff]/40 transition-colors font-mono"
                      />
                      <button
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-2.5 text-white/40 hover:text-white"
                      >
                        {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <span className="text-[10px] text-white/30 block leading-normal">
                      The key is stored securely inside the server session. To use Gemini models, obtain your credential token from the AI Studio UI.
                    </span>
                  </div>

                  {/* AI model dropdown */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 block">AI Model Selection</label>
                    <select
                      value={config.model}
                      onChange={(e) => setConfig({ ...config, model: e.target.value })}
                      className="w-full bg-white/5 border border-white/10 rounded-[4px] text-xs px-3 py-2.5 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 font-mono uppercase cursor-pointer"
                    >
                      <option value="gemini-2.5-flash" className="bg-[#0b0f19]">Gemini 2.5 Flash (Recommended)</option>
                      <option value="gemini-2.5-pro" className="bg-[#0b0f19]">Gemini 2.5 Pro (Heavy Reasoning)</option>
                    </select>
                  </div>

                  {/* Model temperature */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-white/40">
                      <span>Model Temperature (Entropy)</span>
                      <span className="text-[#00d2ff] font-bold">{config.temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.1"
                      value={config.temperature}
                      onChange={(e) => setConfig({ ...config, temperature: parseFloat(e.target.value) })}
                      className="w-full accent-[#00d2ff] bg-white/5 h-1.5 rounded-lg cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-white/30 font-mono uppercase font-semibold">
                      <span>Precise (0.0)</span>
                      <span>Creative (1.0)</span>
                    </div>
                  </div>

                  {/* Handshake connection test */}
                  <div className="bg-white/5 border border-white/5 rounded-[4px] p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-mono text-white/40 uppercase font-bold tracking-widest">Test Connection</span>
                      <button
                        onClick={handleTestHandshake}
                        disabled={testHandshakeStatus === "loading"}
                        className="px-3 py-1.5 bg-[#00d2ff] hover:bg-[#00d2ff]/80 text-slate-950 text-[10px] font-bold uppercase tracking-wider transition-colors rounded-[4px] disabled:opacity-40 cursor-pointer"
                      >
                        {testHandshakeStatus === "loading" ? "Handshaking..." : "Test Handshake"}
                      </button>
                    </div>

                    {testHandshakeStatus !== "idle" && (
                      <div className={`p-2.5 text-[11px] font-mono rounded-[4px] leading-normal border ${
                        testHandshakeStatus === "success"
                          ? "bg-emerald-950/20 border-emerald-500/20 text-emerald-400"
                          : testHandshakeStatus === "error"
                          ? "bg-red-950/20 border-red-500/20 text-red-400"
                          : "bg-white/5 border-white/10 text-white/50"
                      }`}>
                        {testHandshakeMsg}
                      </div>
                    )}
                  </div>

                </div>

                {/* Right Panel: Engine Parameter Bounds */}
                <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] space-y-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/5 pb-2 flex items-center gap-2">
                    <Sliders className="w-4.5 h-4.5 text-[#00d2ff]" />
                    AI Engine Parameters
                  </h3>

                  {/* Batch Size */}
                  <div className="space-y-2">
                    <label className="text-[10px] uppercase font-bold tracking-widest text-white/40 block">
                      Vector Batch Size
                    </label>
                    <input
                      type="number"
                      value={config.batchSize}
                      onChange={(e) => setConfig({ ...config, batchSize: parseInt(e.target.value) || 1024 })}
                      className="w-full bg-white/5 border border-white/10 rounded-[4px] text-xs px-3 py-2 text-white/80 focus:outline-none focus:border-[#00d2ff]/40 transition-colors font-mono"
                    />
                    <span className="text-[10px] text-white/30 block leading-normal">
                      Specifies size of chunks processed via system vectorized routines before uploading classification objects to Gemini context.
                    </span>
                  </div>

                  {/* Threat Confidence Threshold */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-widest text-white/40">
                      <span>Threat Confidence Threshold</span>
                      <span className="text-[#00d2ff] font-bold">{config.confidenceThreshold}%</span>
                    </div>
                    <input
                      type="range"
                      min="50"
                      max="100"
                      step="1"
                      value={config.confidenceThreshold}
                      onChange={(e) => setConfig({ ...config, confidenceThreshold: parseInt(e.target.value) })}
                      className="w-full accent-[#00d2ff] bg-white/5 h-1.5 rounded-lg cursor-pointer"
                    />
                    <span className="text-[10px] text-white/30 block leading-normal mt-1">
                      Threat classifications below this confidence metric are cataloged as 'Monitoring' instead of 'Active'.
                    </span>
                  </div>

                  {/* Active switches */}
                  <div className="space-y-4 pt-2">
                    
                    {/* Auto Mitigation */}
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-white block">Auto Mitigation</span>
                        <span className="text-[10px] text-white/30 block leading-none">Enable security policy trigger on critical alerts</span>
                      </div>
                      <button
                        onClick={() => setConfig({ ...config, autoMitigation: !config.autoMitigation })}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          config.autoMitigation ? "bg-[#00d2ff]" : "bg-white/10"
                        }`}
                      >
                        <div className={`w-4 h-4 bg-[#09090b] rounded-full absolute top-1 transition-transform ${
                          config.autoMitigation ? "left-6" : "left-1"
                        }`} />
                      </button>
                    </div>

                    {/* Live Threat Monitoring */}
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-semibold text-white block">Live Socket Monitoring</span>
                        <span className="text-[10px] text-white/30 block leading-none">Continuously watch standard gateway network cards</span>
                      </div>
                      <button
                        onClick={() => setConfig({ ...config, liveMonitoring: !config.liveMonitoring })}
                        className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                          config.liveMonitoring ? "bg-[#00d2ff]" : "bg-white/10"
                        }`}
                      >
                        <div className={`w-4 h-4 bg-[#09090b] rounded-full absolute top-1 transition-transform ${
                          config.liveMonitoring ? "left-6" : "left-1"
                        }`} />
                      </button>
                    </div>

                  </div>

                </div>

              </div>

              {/* AUDIT TRAIL SECTION */}
              <div className="bg-[#0b0f19] border border-white/10 p-5 rounded-[4px] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#00d2ff]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white font-display">
                      Security & Administrative Audit Trail
                    </h3>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search audit trail..."
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      className="bg-[#09090b] border border-white/10 rounded-[4px] px-8 py-1.5 text-xs w-48 sm:w-60 focus:outline-none focus:border-[#00d2ff]/40 transition-colors font-mono placeholder:text-white/20 text-[#f8fafc]"
                    />
                    <Search className="w-3.5 h-3.5 text-white/30 absolute left-2.5 top-2.5" />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="text-white/30 border-b border-white/5 uppercase text-[9px] tracking-widest">
                        <th className="py-2 font-semibold">Timestamp</th>
                        <th className="py-2 font-semibold">Action Event</th>
                        <th className="py-2 font-semibold">Status</th>
                        <th className="py-2 font-semibold">Initiated By</th>
                        <th className="py-2 font-semibold text-right">Payload details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {auditLogs.filter(log => {
                        const q = auditSearch.toLowerCase();
                        return (
                          log.action?.toLowerCase().includes(q) ||
                          log.status?.toLowerCase().includes(q) ||
                          log.details?.toLowerCase().includes(q) ||
                          log.user?.toLowerCase().includes(q)
                        );
                      }).length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-white/30 text-xs">
                            No administrative events recorded in audit log ledger.
                          </td>
                        </tr>
                      ) : (
                        auditLogs
                          .filter(log => {
                            const q = auditSearch.toLowerCase();
                            return (
                              log.action?.toLowerCase().includes(q) ||
                              log.status?.toLowerCase().includes(q) ||
                              log.details?.toLowerCase().includes(q) ||
                              log.user?.toLowerCase().includes(q)
                            );
                          })
                          .slice()
                          .reverse()
                          .map((log) => (
                            <tr key={log.id} className="hover:bg-white/[0.01] transition-colors text-[11px]">
                              <td className="py-2.5 text-white/40">{new Date(log.timestamp).toLocaleString()}</td>
                              <td className="py-2.5 text-white/80 font-semibold">{log.action}</td>
                              <td className="py-2.5">
                                <span className={`px-1.5 py-0.2 rounded text-[9px] uppercase border ${
                                  log.status === "SUCCESS"
                                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                    : "bg-red-500/10 text-red-400 border-red-500/20"
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                              <td className="py-2.5 text-white/50">{log.user}</td>
                              <td className="py-2.5 text-right text-white/30 max-w-xs truncate" title={log.details}>
                                {log.details}
                              </td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Save Button */}
              <div className="flex justify-end pt-4 border-t border-white/10">
                <button
                  onClick={handleSaveSettings}
                  className="px-6 py-2.5 bg-[#00d2ff] hover:bg-[#00d2ff]/90 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors duration-200 rounded-[4px] flex items-center gap-2 font-mono cursor-pointer"
                >
                  <Check className="w-4.5 h-4.5 stroke-[2.5]" /> Apply AI Configuration
                </button>
              </div>

            </motion.div>
          )}

        </main>

      </div>

    </div>
  );
}
