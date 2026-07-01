<p align="center">
  <img src="https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js" alt="Next.js Badge"/>
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React Badge"/>
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?style=for-the-badge&logo=tailwind-css" alt="Tailwind CSS Badge"/>
  <img src="https://img.shields.io/badge/Google_Gemini-API-orange?style=for-the-badge&logo=google-gemini" alt="Google Gemini Badge"/>
  <img src="https://img.shields.io/badge/Python-3.10-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python Badge"/>
</p>

<h1 align="center">Nexus AI Security</h1>
<h3 align="center">Intelligent Threat Analyzer & Security Operations Center (SOC) Dashboard</h3>

<p align="center">
  <strong>Author:</strong> Hari Jyothi Manohar <br/>
  <strong>Business Alignment:</strong> Enterprise Threat Intelligence & Autonomous Incident Response (Cortex Mapping)
</p>

---

## Executive Summary

Nexus AI Security is a continuous security operations and threat detection dashboard engineered to parse raw multi-vector server logs and automate defensive responses through generative intelligence. By translating highly complex, unstructured network logs into structured incident files and leveraging LLM-based reasoning, the platform empowers security operations teams to classify anomalies, track security postures, and initiate targeted system isolations in real time.

---

## Key Features

- **Log Ingestion Engine**
  Accepts raw security, application, or system log files (such as syslog, auth.log, or custom Nginx gateways) via web-console drag-and-drop or batch API endpoints. Standardizes inconsistent data fields and formats logs into highly dense operational matrices.
  
- **AI Threat Classification**
  Utilizes the high-frequency logical reasoning capabilities of the Google Gemini API to analyze attack vectors, assess confidence ratings, associate Mitre ATT&CK tactics, and calculate risk profiles. Bypasses traditional heuristic limitations to classify multi-step zero-day intrusions.

- **Interactive Mitigation Dashboard**
  An interactive, command-center-like workspace displaying live system telemetry, automated alert feeds, and historical administrative logs. Security engineers can view context-aware playbooks generated specifically for each threat signature and coordinate mitigation step checklists.

---

## Architecture & Workflow

```
[ Raw Server Logs ]
         │
         ▼  (Inbound Ingestion)
┌────────────────────────────────────────────────────────┐
│ 1. Data Processing Layer (Python, NumPy, Pandas)       │
│    - Batching and structure standardization             │
│    - Outlier filtering and noise reduction             │
└────────────────────────────────────────────────────────┘
         │
         ▼  (Structured Log Payloads)
┌────────────────────────────────────────────────────────┐
│ 2. Cognitive Analysis Layer (Google Gemini AI Studio)   │
│    - Classification, Severity Mapping, and Confidence  │
│    - Contextual Playbook and Mitigation Generation      │
└────────────────────────────────────────────────────────┘
         │
         ▼  (Threat Intelligence JSON)
┌────────────────────────────────────────────────────────┐
│ 3. Enterprise Control Center (Next.js 14 Dashboard)    │
│    - Live telemetry feeds, active ledger components    │
│    - Administrative action logging & simulated containment│
└────────────────────────────────────────────────────────┘
```

1. **Ingestion & Structuring:** Unstructured text files or raw gateway events are ingested into the platform. A local high-performance processing pipeline utilizing Python, NumPy, and Pandas performs cleaning, removes system noise, and partitions logs into balanced processing batches.
2. **Cognitive Vector Analysis:** Structured log payloads are securely dispatched to the Google Gemini API. The LLM performs high-reasoning classification, identifying the intrusion category (e.g., SQL Injection, SSH Brute Force, Anomalous Scanning) and mapping them directly to Mitre ATT&CK IDs.
3. **Control Center Rendering:** Real-time JSON results are mapped directly to the Next.js frontend, updating active system metrics (e.g., threat count, mean-time-to-contain, and severity trends) and generating interactive checklists for SOC operators.

---

## Installation & Local Setup

### Prerequisites

- Node.js (v18.x or higher)
- npm or yarn
- Python 3.10+
- A Google AI Studio API Key (Gemini API)

### 1. Clone the Repository

```bash
git clone https://github.com/haricoder-cyber/nexus-ai-security.git
cd nexus-ai-security
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory and append your secure credentials:

```env
# .env Configuration
GEMINI_API_KEY=your_actual_gemini_api_key_here
PORT=3000
NODE_ENV=development
```

### 3. Install Dependencies

Install the frontend and backend package dependencies:

```bash
npm install
```

Ensure your Python virtual environment is active and run the pip installation for log-processing modules:

```bash
pip install numpy pandas
```

### 4. Run the Development Server

Boot up the local concurrent development server hosting the frontend interface and security APIs:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to view the active dashboard.

---

## Simulation Notice

> ⚠️ **Disclaimer:** All incident mitigation procedures, firewall command checklists, and network host "Contain" buttons executed within this application are strictly simulated for frontend portfolio demonstration and architectural modeling purposes. No active command-line `iptables`, router ACL rules, or physical firewall configurations will be executed, modified, or degraded on your local system during use.
