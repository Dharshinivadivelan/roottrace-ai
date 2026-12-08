# RootTrace AI

### AI-Powered Root Cause Analysis and Intelligent Incident Investigation Platform

RootTrace AI is an intelligent software incident investigation
platform designed to analyze distributed application logs,
identify abnormal system behavior, rank potential root causes,
and generate evidence-grounded investigation reports.

The platform combines deterministic analysis, machine learning,
and a multi-agent investigation architecture to assist developers,
DevOps engineers, and system reliability engineers in understanding
complex software failures.

---

## Project Overview

Modern distributed applications consist of multiple interconnected
services. A failure in one service can propagate across several
dependent services, making the original source of failure difficult
to identify.

Traditional log monitoring systems primarily provide alerts and
individual error messages. RootTrace AI goes beyond alert generation
by correlating logs, reconstructing request execution paths,
analyzing failure propagation, detecting anomalies, and investigating
potential root causes.

The system distinguishes observed evidence from possible explanations
and identifies additional information required for investigation.

---

## Key Features

| Feature | Description |
|---|---|
| Incident Simulation | Generates realistic synthetic microservice incidents |
| Trace Correlation | Groups related logs using distributed trace identifiers |
| Dependency Graph | Reconstructs observed service interactions |
| Failure Propagation | Identifies potential cascading failure paths |
| Hybrid Root Cause Analysis | Ranks suspected services using multiple evidence signals |
| External Log Ingestion | Accepts and normalizes external application logs |
| File Upload | Supports JSON-based log file investigation |
| ML Anomaly Detection | Detects abnormal trace behavior |
| Silent Anomaly Detection | Identifies abnormal behavior even without explicit error logs |
| Multi-Agent Investigation | Coordinates specialized investigation agents |
| Evidence Registry | Maintains identifiable and deduplicated evidence |
| Hypothesis Generation | Generates possible incident explanations |
| Hypothesis Verification | Evaluates explanations against available evidence |
| Contradiction Detection | Identifies conflicting evidence |
| Iterative Investigation | Refines investigations within controlled limits |
| Remediation Recommendations | Suggests advisory corrective and investigative actions |
| Report Generation | Produces structured and readable incident reports |
| Failure Recovery | Handles transient agent failures using controlled retries |
| Execution History | Records agent execution and recovery information |
| Reliability Evaluation | Evaluates structural evidence and recommendation integrity |

---

## System Architecture

```mermaid
flowchart TD
    A[Incident Simulator] --> D[Investigation Engine]
    B[External Application Logs] --> C[Log Ingestion]
    F[JSON File Upload] --> C
    C --> D

    D --> E[Trace Correlation]
    E --> G[Service Dependency Graph]
    G --> H[Failure Propagation Analysis]
    H --> I[Hybrid Root Cause Ranking]

    D --> J[ML Anomaly Detection]

    I --> K[Integrated Investigation Engine]
    J --> K

    K --> L[Evidence Collection Agent]
    L --> M[Hypothesis Generation Agent]
    M --> N[Hypothesis Verification Agent]
    N --> O[Contradiction Detection Agent]

    O --> P{Continue Investigation?}
    P -->|Yes| L
    P -->|No| Q[Remediation Agent]

    Q --> R[Report Generation Agent]
    R --> S[Investigation Report]

    T[Optional LLM Provider] -.-> M
    U[Failure Recovery and Execution History] -.-> K
    V[Reliability Evaluation] -.-> S
```

---

## Multi-Agent Investigation System

RootTrace AI uses six specialized investigation agents coordinated
by an integrated investigation engine.

### 1. Evidence Collection Agent

Collects evidence from:

- Distributed trace analysis
- Service dependency graphs
- Failure propagation analysis
- Root cause rankings
- Machine learning anomaly predictions

Evidence is registered with unique identifiers and source information.

### 2. Hypothesis Generation Agent

Generates potential explanations for detected incidents.

Supports:

- Deterministic hypothesis generation
- Optional LLM-assisted hypothesis generation
- Evidence-linked explanations
- Missing evidence identification
- Deterministic fallback

### 3. Hypothesis Verification Agent

Evaluates hypotheses using available evidence.

Hypothesis states include:

- PROPOSED
- SUPPORTED
- CONTRADICTED
- INSUFFICIENT_EVIDENCE

A supported hypothesis represents available supporting evidence,
not necessarily a confirmed underlying root cause.

### 4. Contradiction Detection Agent

Identifies conflicting evidence and inconsistent hypotheses.

Prevents conflicting observations from being treated as
unconditionally verified conclusions.

### 5. Remediation Agent

Generates prioritized recommendations based on investigation findings.

Recommendations may include:

- Service health inspection
- Dependency availability checks
- Database connectivity investigation
- Resource utilization analysis
- Additional telemetry collection

All remediation recommendations require human approval.

The system does not automatically execute corrective actions.

### 6. Report Generation Agent

Produces structured incident investigation reports containing:

- Executive summary
- Incident overview
- Evidence analysis
- Root cause candidates
- Hypothesis analysis
- Contradictions
- Missing information
- Recommended actions
- Investigation limitations
- Investigation statistics

---

## Iterative Investigation

The investigation engine supports bounded iterative analysis.

Each iteration performs:

1. Evidence collection
2. Hypothesis generation
3. Hypothesis verification
4. Contradiction detection
5. Progress evaluation

The investigation stops when:

- No unresolved hypotheses remain
- No new investigation progress is detected
- The maximum iteration limit is reached
- A critical agent failure occurs
- The investigation is no longer active

This prevents uncontrolled investigation loops.

---

## Machine Learning Anomaly Detection

RootTrace AI includes a trace-level novelty detection pipeline.

### Evaluated Algorithms

- Isolation Forest
- Local Outlier Factor
- One-Class SVM

### Extracted Features

| Feature | Description |
|---|---|
| duration_ms | Total trace execution duration |
| log_count | Number of log events |
| service_count | Number of participating services |
| info_count | Informational log count |
| warning_count | Warning log count |
| error_count | Error log count |
| error_ratio | Proportion of error logs |
| warning_ratio | Proportion of warning logs |
| service_transition_count | Number of service transitions |
| max_event_gap_ms | Maximum interval between log events |
| avg_event_gap_ms | Average interval between log events |
| unique_message_ratio | Proportion of unique log messages |

### Supported Synthetic Anomaly Patterns

- Silent latency
- Excessive retries
- Error bursts
- Warning spikes
- Service explosion
- Abnormal event gaps
- Abnormally short traces

### Experimental Dataset

| Dataset | Number of Traces |
|---|---:|
| Normal Training Dataset | 2,000 |
| Validation Dataset | 300 |
| Testing Dataset | 500 |
| Total | 2,800 |

The experimental pipeline compares candidate algorithms and feature
sets using validation metrics before evaluating the selected model
on the held-out testing dataset.

The datasets are synthetically generated. Performance on these
datasets does not establish real-world production accuracy.

---

## Hybrid Root Cause Analysis

The root cause ranking engine combines multiple evidence signals:

- Earliest abnormal service activity
- First observed error
- Direct failure indicators
- Performance degradation indicators
- Error and warning frequency
- Cross-service error references
- Observed dependency relationships
- Potential downstream failure propagation

Generic downstream HTTP errors receive a ranking penalty to reduce
the likelihood of treating symptoms as original failure sources.

Ranking scores represent heuristic evidence strength and are not
calibrated probabilities.

---

## Example Investigation

Consider the following distributed application failure:

```text
API Gateway
    |
    v
Order Service
    |
    v
Database Service
    |
    X Database Connection Failure
    |
    v
Order Processing Failure
    |
    v
API Gateway HTTP 503
```

RootTrace AI can identify:

- Database Service as a leading root cause candidate.
- Order Service failure as a potential downstream consequence.
- API Gateway HTTP 503 as an observed failure symptom.

Possible hypotheses include:

- Database connectivity failure
- Database connection pool exhaustion
- Database service unavailability

The system evaluates available evidence and identifies additional
information required to distinguish these explanations.

A database failure candidate does not automatically prove
connection pool exhaustion or another specific underlying mechanism.

---

## Agent Reliability and Failure Recovery

The agent execution framework supports:

- Controlled retry policies
- Exponential backoff
- Transient failure classification
- Permanent failure handling
- Critical and non-critical agent distinction
- Agent execution history
- In-memory state rollback for failed agent processing
- Partial investigation results
- Recovery statistics

Critical agent failures can terminate the investigation.

Non-critical agent failures can allow the investigation to continue
with a partial result.

---

## Evidence Grounding and Reliability

RootTrace AI maintains structured references between:

- Evidence
- Hypotheses
- Contradictions
- Recommendations

The reliability evaluation module checks:

- Invalid evidence references
- Unsupported hypothesis references
- Conflicting evidence references
- Recommendation approval requirements
- Investigation execution statistics

These checks establish structural consistency.

They do not guarantee semantic correctness, complete hallucination
prevention, or production remediation safety.

---

## Technology Stack

| Category | Technology |
|---|---|
| Programming Language | Python |
| Backend Framework | FastAPI |
| API Server | Uvicorn |
| Data Validation | Pydantic |
| Machine Learning | Scikit-learn |
| Data Processing | NumPy, Pandas |
| Model Persistence | Joblib |
| AI Architecture | Custom Multi-Agent Framework |
| Optional LLM Integration | OpenAI API |
| Configuration | Python-dotenv |
| Automated Testing | Pytest |
| API Testing | HTTPX |
| Version Control | Git |
| Repository Hosting | GitHub |
| API Documentation | Swagger UI |

---

## Project Structure

```text
roottrace-ai/
|
|-- agents/
|   |-- __init__.py
|   |-- agent_api.py
|   |-- agent_evaluator.py
|   |-- agent_protocol.py
|   |-- agent_schema.py
|   |-- base_agent.py
|   |-- contradiction_agent.py
|   |-- demo_evidence_agent.py
|   |-- demo_integrated_investigation.py
|   |-- demo_orchestrator.py
|   |-- evidence_agent.py
|   |-- evidence_registry.py
|   |-- execution_history.py
|   |-- failure_handler.py
|   |-- hypothesis_agent.py
|   |-- integrated_investigator.py
|   |-- investigation_state.py
|   |-- iteration_controller.py
|   |-- iterative_investigator.py
|   |-- llm_provider.py
|   |-- orchestrator.py
|   |-- remediation_agent.py
|   |-- report_agent.py
|   |-- verification_agent.py
|
|-- ingestion/
|-- investigation/
|-- simulator/
|-- ml/
|-- datasets/
|-- models/
|-- samples/
|-- tests/
|
|-- main.py
|-- requirements.txt
|-- .env.example
|-- .gitignore
|-- README.md
```

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Dharshinivadivelan/roottrace-ai.git
cd roottrace-ai
```

### 2. Create a Virtual Environment

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Linux or macOS:

```bash
source .venv/bin/activate
```

### 3. Install Dependencies

```bash
python -m pip install -r requirements.txt
```

### 4. Configure Environment Variables

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Linux or macOS:

```bash
cp .env.example .env
```

Default configuration:

```env
LLM_PROVIDER=disabled
OPENAI_API_KEY=
OPENAI_MODEL=
LLM_TIMEOUT_SECONDS=30
LLM_MAX_RETRIES=1
LLM_MAX_OUTPUT_TOKENS=2000
```

The investigation system supports deterministic operation without
requiring a paid LLM API.

To enable optional OpenAI integration, configure a valid API key,
supported model, and the appropriate provider setting.

Never commit private API credentials to the repository.

### 5. Machine Learning Artifacts

Generated datasets and trained model artifacts are excluded from
version control.

The machine learning artifacts must be regenerated using the
project's dataset generation and model training pipeline.

When a trained model is unavailable, the investigation engine
reports the ML analysis limitation rather than silently treating
the system as normal.

### 6. Start the Backend

```bash
python -m uvicorn main:app --reload
```

Local API:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

---

## API Endpoints

### Core Investigation APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | / | Application information |
| GET | /scenarios | Available incident scenarios |
| GET | /simulate/{scenario_name} | Generate incident logs |
| GET | /dataset/{scenario_name} | Generate mixed log dataset |
| GET | /analyze/{scenario_name} | Analyze incident traces |
| GET | /investigate/{scenario_name} | Perform core investigation |
| POST | /investigate/logs | Investigate external logs |
| POST | /investigate/file | Investigate uploaded JSON file |

### Machine Learning APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /ml/model | Machine learning model information |
| POST | /ml/analyze | Analyze logs for anomalies |

### Multi-Agent Investigation APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | /agents/status | Agent system configuration and capabilities |
| GET | /agents/investigate/{scenario_name} | Investigate simulated incident |
| POST | /agents/investigate/logs | Investigate external application logs |
| POST | /agents/investigate/file | Investigate uploaded JSON logs |

---

## Available Incident Scenarios

| Scenario | Description |
|---|---|
| database_failure | Database connection failure |
| payment_failure | Payment processing failure |
| api_timeout | API request timeout |
| authentication_failure | Authentication-related failure |
| successful_request | Healthy request execution |

---

## Example API Usage

### Simulated Incident Investigation

```http
GET /agents/investigate/database_failure?noise_count=20&max_iterations=3
```

### External Log Investigation

```http
POST /agents/investigate/logs
Content-Type: application/json
```

```json
{
  "max_iterations": 3,
  "logs": [
    {
      "timestamp": "2026-01-01T10:00:00Z",
      "service": "api-gateway",
      "level": "INFO",
      "message": "Incoming order request",
      "trace_id": "trace-001"
    },
    {
      "timestamp": "2026-01-01T10:00:01Z",
      "service": "database-service",
      "level": "ERROR",
      "message": "Database connection failed",
      "trace_id": "trace-001"
    },
    {
      "timestamp": "2026-01-01T10:00:02Z",
      "service": "order-service",
      "level": "ERROR",
      "message": "Order processing failed",
      "trace_id": "trace-001"
    },
    {
      "timestamp": "2026-01-01T10:00:03Z",
      "service": "api-gateway",
      "level": "ERROR",
      "message": "HTTP 503 Service Unavailable",
      "trace_id": "trace-001"
    }
  ]
}
```

---

## Investigation Output

The integrated investigation response contains:

- Investigation identifier
- Investigation status
- Original incident analysis
- Root cause candidates
- Registered evidence
- Generated hypotheses
- Detected contradictions
- Remediation recommendations
- Iteration history
- Agent execution history
- Recovery statistics
- Reliability evaluation
- Missing information
- Final investigation report

### Investigation Statuses

| Status | Meaning |
|---|---|
| PENDING | Investigation has not started |
| RUNNING | Investigation is in progress |
| COMPLETED | Investigation completed without identified unresolved conditions |
| PARTIAL | Investigation produced results with unresolved conditions or limitations |
| FAILED | Investigation could not complete successfully |

---

## Automated Testing

The project includes automated tests covering:

- Incident simulation
- Log generation
- Trace correlation
- Dependency graph construction
- Failure propagation
- Root cause ranking
- Log ingestion and normalization
- File parsing
- Machine learning components
- Agent communication
- Investigation state management
- Evidence registration
- Hypothesis generation and verification
- Contradiction detection
- Iterative investigation
- Remediation recommendations
- Report generation
- Agent failure recovery
- Integrated investigation
- API validation
- End-to-end investigation workflows

Run the complete test suite:

```bash
python -m pytest tests/ -q
```

Generate a coverage report with pytest-cov installed:

```bash
python -m pytest tests/ --cov=agents --cov=ingestion --cov=investigation --cov=ml --cov=simulator --cov=main --cov-branch --cov-report=term-missing --cov-report=html
```

---

## What Makes RootTrace AI Different?

RootTrace AI is designed as an investigation-oriented platform
rather than only a log monitoring or conversational AI application.

| Basic Log Analysis Approach | RootTrace AI Approach |
|---|---|
| Individual error messages | Correlated request execution traces |
| Static error detection | ML-based behavioral anomaly detection |
| Isolated service failures | Potential cascading failure analysis |
| Single suspected explanation | Multiple investigation hypotheses |
| Unstructured AI explanations | Structured evidence references |
| One-pass analysis | Bounded iterative investigation |
| Generic recommendations | Hypothesis-linked advisory actions |
| Limited investigation history | Agent execution and recovery records |

The project combines these capabilities into a unified,
inspectable investigation workflow.

This comparison describes the project's design objectives relative
to basic log analysis approaches. It does not establish superiority
over existing enterprise observability platforms.

---

## Current Limitations

- Machine learning experiments primarily use synthetic datasets.
- Log-based dependency graphs represent observed interactions,
  not independently verified causal relationships.
- Root cause ranking scores are heuristic rather than probabilities.
- Some underlying failure mechanisms require additional telemetry.
- Structural evidence checks do not guarantee semantic correctness.
- Optional LLM output may contain inaccurate explanations.
- External logs require appropriate privacy and security controls.
- Live infrastructure monitoring is not currently implemented.
- Automated corrective actions are intentionally disabled.
- Production authentication and rate limiting require further work.

---

## Development Roadmap

| Phase | Module | Status |
|---|---|---|
| 1 | Project Setup | Implemented |
| 2 | Incident Simulation | Implemented |
| 3 | Trace Correlation | Implemented |
| 4 | Dependency Graph and Failure Propagation | Implemented |
| 5 | Hybrid Root Cause Analysis | Implemented |
| 6 | External Log Ingestion | Implemented |
| 7 | File-Based Log Upload | Implemented |
| 8 | Machine Learning Anomaly Detection | Implemented |
| 9 | Multi-Agent AI Investigation | Implemented |
| 10 | Interactive Frontend Dashboard | Planned |
| 11 | Live Deployment | Planned |

---

## Future Enhancements

- Interactive incident investigation dashboard
- Service dependency graph visualization
- Trace timeline visualization
- Anomaly detection analytics
- Agent execution visualization
- Investigation report export
- Persistent investigation history
- OpenTelemetry integration
- Real-world incident dataset evaluation
- Live cloud deployment
- Production security controls

---

## Author

**Dharshini Vadivelan**

Artificial Intelligence and Data Science

RootTrace AI is developed as an AI-driven software engineering
and incident investigation project.

---

## Project Status

Active Development

Backend investigation capabilities and the multi-agent
architecture have been implemented.

Frontend development and deployment are upcoming.

---

**RootTrace AI — From Error Logs to Evidence-Grounded Incident Investigation.**