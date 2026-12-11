# RootTrace AI

### Intelligent Incident Investigation and Root Cause Analysis Platform

RootTrace AI is an AI-powered incident investigation platform designed to analyze distributed application logs, correlate request traces, detect anomalous behavior, identify potential root causes, and generate evidence-driven remediation recommendations.

The platform combines deterministic analysis, machine learning, graph-based reasoning, and a specialized multi-agent investigation system within an interactive observability dashboard.

---

## Project Highlights

| Metric | Result |
|---|---:|
| Backend Automated Tests Passed | 1,203 |
| Frontend Automated Tests Passed | 312 |
| Total Automated Tests Passed | 1,515 |
| Specialized Investigation Agents | 6 |
| Machine Learning Experiments | 14 |
| Trace-Level ML Features | 12 |
| Simulated Incident Scenarios | 5 |
| Investigation Report Sections | 12 |
| Main JavaScript Bundle Reduction | 62.85% |

---

## Problem Statement

Modern distributed applications generate large volumes of logs across interconnected services.

When an incident occurs, identifying the original source of failure becomes challenging because errors may propagate across multiple services.

Traditional log monitoring systems provide visibility into individual errors but often require engineers to manually correlate events, investigate dependencies, and evaluate alternative explanations.

RootTrace AI addresses this challenge by integrating multiple analytical techniques into a unified incident investigation workflow.

---

## Objectives

- Automatically normalize and analyze application logs.
- Correlate distributed events using trace identifiers.
- Reconstruct observed service interactions.
- Identify potential failure origins.
- Detect anomalous request behavior.
- Generate and verify incident hypotheses.
- Identify contradictory and insufficient evidence.
- Recommend prioritized investigation and remediation actions.
- Generate structured and exportable incident reports.

---

## System Architecture

```mermaid
flowchart TD
    A[Simulated Incidents] --> D[Log Ingestion]
    B[External JSON Logs] --> D
    C[JSON File Upload] --> D

    D --> E[Log Validation and Normalization]
    E --> F[Trace Correlation]

    F --> G[Service Dependency Graph]
    F --> H[Machine Learning Anomaly Detection]
    G --> I[Failure Propagation Analysis]
    I --> J[Hybrid Root Cause Ranking]

    H --> K[Integrated Investigation Engine]
    J --> K
    F --> K

    K --> L[Multi-Agent Investigation System]

    L --> M[Evidence Agent]
    M --> N[Hypothesis Agent]
    N --> O[Verification Agent]
    O --> P[Contradiction Agent]

    P --> Q{Continue Investigation?}
    Q -->|Additional Iteration| M
    Q -->|Finalize| R[Remediation Agent]

    R --> S[Report Agent]
    S --> T[FastAPI REST API]
    T --> U[React Investigation Dashboard]
```

---

## Core Features

### 1. Intelligent Log Ingestion

- Simulated incident generation.
- External JSON log ingestion.
- JSON file upload.
- Alternative field-name normalization.
- Timestamp validation and UTC normalization.
- Severity normalization.
- Invalid log rejection.
- Partial ingestion support.

### 2. Distributed Trace Analysis

- Trace identifier correlation.
- Chronological event reconstruction.
- Request duration calculation.
- Service participation analysis.
- Healthy, warning, and failed trace classification.
- Interactive trace timelines.

### 3. Service Dependency Visualization

- Directed service interaction graphs.
- Service-level error and warning statistics.
- Observed failure sequence visualization.
- Interactive graph navigation.
- Incoming and outgoing service relationships.
- Potential root cause highlighting.

### 4. Hybrid Root Cause Analysis

The ranking engine evaluates potential root cause candidates using multiple evidence signals.

These include:

- Earliest abnormal event.
- First observed error.
- Direct failure indicators.
- Performance-related indicators.
- Error frequency.
- Warning frequency.
- Cross-service references.
- Downstream error relationships.
- Generic downstream error penalties.

The resulting scores represent evidence-based rankings rather than calibrated probabilities.

### 5. Machine Learning Anomaly Detection

RootTrace AI uses trace-level behavioral features to detect abnormal request patterns.

The experimental framework evaluates:

- Isolation Forest.
- Local Outlier Factor.
- One-Class Support Vector Machine.

The selected model uses Local Outlier Factor in novelty detection mode with the full feature set.

Capabilities include:

- Trace-level anomaly classification.
- Anomaly score generation.
- Threshold comparison.
- Error-free anomaly detection.
- Feature-level analytical indicators.
- Model performance evaluation.

### 6. Multi-Agent Investigation

Six specialized agents collaborate to investigate incidents, evaluate hypotheses, identify evidence limitations, and generate recommendations.

### 7. Evidence Explorer

- Evidence classification.
- Evidence source inspection.
- Trace and service references.
- Analytical finding inspection.
- Hypothesis-to-evidence relationships.

### 8. Hypothesis Verification

- Alternative incident explanations.
- Supporting evidence.
- Opposing evidence.
- Missing evidence identification.
- Contradiction analysis.
- Explicit unresolved hypothesis states.

### 9. Intelligent Remediation

- Prioritized recommendations.
- Evidence-linked investigation actions.
- Hypothesis-linked recommendations.
- Human review requirements.
- Exportable remediation plans.

The system does not automatically execute production commands or modify infrastructure.

### 10. Investigation Reports

- Executive summary.
- Incident overview.
- Evidence analysis.
- Root cause candidates.
- Hypothesis analysis.
- Contradictions.
- Missing information.
- Recommended actions.
- Investigation limitations.
- Investigation statistics.
- Execution statistics.
- Recovery summary.

Reports support structured inspection, readable text, JSON export, text export, and browser-based PDF printing.

---

## Multi-Agent Architecture

| Agent | Responsibility |
|---|---|
| Evidence Agent | Collects and organizes analytical evidence |
| Hypothesis Agent | Generates possible incident explanations |
| Verification Agent | Evaluates hypotheses against available evidence |
| Contradiction Agent | Identifies conflicting and insufficient evidence |
| Remediation Agent | Generates prioritized advisory recommendations |
| Report Agent | Consolidates investigation findings |

### Investigation Workflow

```mermaid
flowchart LR
    A[Evidence] --> B[Hypothesis]
    B --> C[Verification]
    C --> D[Contradiction Analysis]
    D --> E{Further Progress?}
    E -->|Yes| A
    E -->|No| F[Remediation]
    F --> G[Final Report]
```

### Agent System Capabilities

- Iterative investigation.
- Configurable iteration limits.
- Execution history.
- Agent-level performance statistics.
- Retry and recovery handling.
- Investigation stop conditions.
- Evidence reference validation.
- Optional LLM integration.
- Deterministic fallback.
- Explicit partial investigation outcomes.

---

## Machine Learning Methodology

### Feature Engineering

The anomaly detection engine extracts 12 trace-level features.

| Feature | Description |
|---|---|
| duration_ms | Total trace duration |
| log_count | Number of log events |
| service_count | Number of participating services |
| info_count | Information event count |
| warning_count | Warning event count |
| error_count | Error event count |
| error_ratio | Proportion of error events |
| warning_ratio | Proportion of warning events |
| service_transition_count | Observed service transitions |
| max_event_gap_ms | Maximum interval between events |
| avg_event_gap_ms | Average interval between events |
| unique_message_ratio | Proportion of unique messages |

### Experimental Design

| Dataset | Samples |
|---|---:|
| Training | 2,000 |
| Validation | 300 |
| Testing | 500 |

The training dataset contains normal synthetic request behavior.

The validation and testing datasets contain both normal and anomalous synthetic traces.

The experimental framework evaluates 14 model configurations across different algorithms and feature sets.

### Model Selection

Models are evaluated using metrics including:

- Precision.
- Recall.
- F1-score.
- ROC-AUC.
- False positive rate.

Model selection prioritizes validation F1-score, followed by ROC-AUC and false positive rate.

The held-out test dataset is used to evaluate the selected configuration.

### Model Limitations

The current model is trained and evaluated using synthetic datasets.

Performance on real-world production workloads has not been established. Production adoption requires representative data, threshold calibration, drift monitoring, and additional validation.

---

## Technology Stack

### Backend

| Technology | Purpose |
|---|---|
| Python | Core investigation logic |
| FastAPI | REST API |
| Pydantic | Data validation |
| Uvicorn | ASGI server |
| NumPy | Numerical computation |
| Pandas | Data processing |
| Scikit-learn | Machine learning |
| Joblib | Model persistence |
| Pytest | Automated testing |

### Frontend

| Technology | Purpose |
|---|---|
| React | User interface |
| TypeScript | Type-safe development |
| Vite | Development and production bundling |
| Tailwind CSS | Styling |
| shadcn/ui | UI components |
| React Router | Application routing |
| Zustand | State management |
| TanStack Query | Server-state management |
| React Flow | Graph visualization |
| Dagre | Graph layout |
| Lucide React | Icons |
| Vitest | Automated testing |
| ESLint | Code quality validation |

---

## Application Workspaces

| Workspace | Function |
|---|---|
| Overview | System and investigation overview |
| Investigation | Incident investigation execution |
| Log Explorer | Log inspection and filtering |
| Trace Explorer | Distributed request analysis |
| Service Graph | Service interaction visualization |
| Root Cause Analysis | Evidence-based candidate ranking |
| ML Anomalies | Machine learning predictions |
| AI Agents | Multi-agent execution analysis |
| Evidence Explorer | Investigation evidence repository |
| Hypotheses | Alternative explanation verification |
| Remediation | Prioritized recommendations |
| Reports | Consolidated investigation documentation |
| Settings | Application configuration interface |

---

## Supported Incident Scenarios

| Scenario | Description |
|---|---|
| database_failure | Database connectivity failure |
| payment_failure | Payment processing failure |
| api_timeout | Service timeout and latency |
| authentication_failure | Authentication-related warnings |
| successful_request | Normal distributed request |

Simulated incidents can be combined with configurable background log events.

---

## API Reference

### System and Simulation

| Method | Endpoint |
|---|---|
| GET | `/` |
| GET | `/scenarios` |
| GET | `/simulate/{scenario_name}` |
| GET | `/dataset/{scenario_name}` |
| GET | `/analyze/{scenario_name}` |

### Investigation

| Method | Endpoint |
|---|---|
| GET | `/investigate/{scenario_name}` |
| POST | `/investigate/logs` |
| POST | `/investigate/file` |

### Machine Learning

| Method | Endpoint |
|---|---|
| GET | `/ml/model` |
| POST | `/ml/analyze` |

### Multi-Agent Investigation

| Method | Endpoint |
|---|---|
| GET | `/agents/status` |
| GET | `/agents/investigate/{scenario_name}` |
| POST | `/agents/investigate/logs` |
| POST | `/agents/investigate/file` |

Interactive API documentation is available at:

`http://127.0.0.1:8000/docs`

---

## Example Investigation

Run a simulated database failure investigation:

```bash
curl "http://127.0.0.1:8000/agents/investigate/database_failure?noise_count=0&max_iterations=3"
```

A representative investigation produced:

| Metric | Result |
|---|---|
| Input Logs | 5 |
| Correlated Traces | 1 |
| Participating Services | 3 |
| Collected Evidence | 5 |
| Generated Hypotheses | 5 |
| Supported Hypotheses | 2 |
| Unresolved Hypotheses | 3 |
| Agent Executions | 10 |
| Successful Agent Executions | 10 |
| Recommended Actions | 13 |
| Investigation Iterations | 2 |
| Stop Reason | No New Progress |
| Investigation Status | Partial |

The investigation identifies a database-related root cause candidate while retaining uncertainty about the exact underlying failure mechanism.

---

## Example External Log Format

```json
[
  {
    "timestamp": "2026-12-11T10:00:00Z",
    "trace_id": "trace-001",
    "service": "api-gateway",
    "level": "INFO",
    "message": "Incoming order request"
  },
  {
    "timestamp": "2026-12-11T10:00:01Z",
    "trace_id": "trace-001",
    "service": "database-service",
    "level": "ERROR",
    "message": "Database connection refused"
  }
]
```

---

## Project Structure

```text
roottrace-ai/
├── agents/
├── investigation/
├── datasets/
├── models/
├── tests/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── stores/
│   │   ├── styles/
│   │   ├── types/
│   │   └── utils/
│   ├── tests/
│   └── package.json
├── main.py
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

---

## Local Installation

### Prerequisites

- Python 3.11
- Node.js compatible with the project's Vite version
- npm
- Git

### Clone the Repository

```bash
git clone https://github.com/Dharshinivadivelan/roottrace-ai.git
cd roottrace-ai
```

### Backend Setup

Create a Python virtual environment:

```bash
python -m venv .venv
```

Activate the environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```

Create the environment configuration:

```powershell
Copy-Item .env.example .env
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

Backend address:

`http://127.0.0.1:8000`

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm ci
```

Create the frontend environment configuration:

```powershell
Copy-Item .env.example .env
```

Configure the backend API address using the provided environment template.

Start the frontend:

```bash
npm run dev
```

Frontend address:

`http://localhost:5173`

### Machine Learning Artifacts

The trained model artifacts and generated datasets are not committed to the repository.

The repository's model training workflow must be executed to regenerate the required artifacts.

Without a trained model, anomaly detection may report that the model is unavailable.

---

## Environment Configuration

The backend supports optional LLM integration.

Example configuration:

```env
LLM_PROVIDER=disabled
OPENAI_API_KEY=
OPENAI_MODEL=
LLM_TIMEOUT_SECONDS=30
LLM_MAX_RETRIES=1
LLM_MAX_OUTPUT_TOKENS=2000
```

The default deterministic investigation workflow does not require an external LLM API key.

Never commit real API keys or private environment configuration files.

---

## Automated Testing

### Backend

```bash
python -m pytest -q
```

Latest verified result:

```text
1203 passed in 20.73s
```

### Frontend

```bash
cd frontend
npx vitest run
```

Latest verified result:

```text
Test Files  12 passed (12)
Tests       312 passed (312)
Duration    3.12s
```

### TypeScript Validation

```bash
npx tsc -b --pretty false
```

### Code Quality

```bash
npm run lint
```

### Production Build

```bash
npm run build
```

### Production Preview

```bash
npm run preview
```

The latest recorded automated regression runs passed a combined total of 1,515 tests.

Passing automated tests does not guarantee complete functional coverage or production reliability.

---

## Performance Optimization

The frontend implements route-based lazy loading and JavaScript code splitting.

| Metric | Before | After |
|---|---:|---:|
| Main JavaScript Bundle | 1,018.73 kB | 378.50 kB |
| Largest JavaScript Chunk | 1,018.73 kB | 378.50 kB |
| Chunks Above 500 kB | Present | None |

**Main JavaScript bundle reduction: 62.85%.**

This measurement represents the generated main JavaScript bundle size, not total application size or measured browser loading time.

---

## Responsible AI and Safety

RootTrace AI is designed as an investigation assistance platform.

- Root cause rankings are not definitive diagnoses.
- Anomaly scores are not calibrated probabilities.
- Observed service relationships do not establish causality.
- Hypotheses may remain unresolved.
- Evidence reference validation does not guarantee factual correctness.
- Remediation recommendations require human review.
- Automatic infrastructure modification is disabled.
- Sensitive operational logs should not be submitted without appropriate authorization and redaction.

---

## Current Limitations

- Machine learning evaluation uses synthetic datasets.
- Real-world production validation remains necessary.
- Investigation accuracy depends on available log quality.
- Missing telemetry may prevent root cause confirmation.
- Service interaction graphs represent observed trace relationships.
- Persistent investigation storage is not part of the current workflow.
- Production authentication and rate limiting require further implementation.
- Sensitive log redaction requires additional implementation.
- Some frontend build warnings remain under review.

---

## Future Enhancements

- Real-world observability platform integration.
- OpenTelemetry integration.
- Streaming log ingestion.
- Persistent incident investigation history.
- Authentication and role-based access control.
- API rate limiting.
- Sensitive data redaction.
- Production model calibration.
- Model drift monitoring.
- Historical incident similarity analysis.
- Continuous incident evaluation.
- Additional end-to-end automated tests.

---

## Project Status

Core backend, machine learning, multi-agent investigation, and frontend dashboard implementations are available.

Local automated regression testing has been completed successfully.

Production security review, deployment configuration, and live environment verification remain in progress.

---

## Author

**Dharshini Vadivelan**

Artificial Intelligence and Data Science

Final Year Engineering Project

---

## Project Vision

RootTrace AI aims to reduce manual incident investigation effort by combining distributed system observability, machine learning, evidence-driven reasoning, and human-supervised remediation within a unified investigation platform.