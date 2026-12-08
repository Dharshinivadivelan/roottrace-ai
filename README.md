# RootTrace AI

### Intelligent Incident Investigation and Root Cause Analysis Platform

RootTrace AI is a software engineering project designed to
automate incident investigation, identify potential root
causes, and explain failure propagation across distributed
software systems.

## Problem Statement

Modern distributed applications generate large volumes of
logs across multiple interconnected services.

When an incident occurs, engineers must manually analyze
logs, correlate requests, identify affected services, and
determine the underlying cause of failure.

This process is time-consuming and becomes increasingly
complex as the number of services grows.

RootTrace AI aims to simplify this process through automated
log correlation, graph-based analysis, explainable root
cause ranking, and planned AI-assisted investigation.

## Current Features

- Structured incident log generation
- Dynamic incident simulation
- Randomized incident timelines
- Background noise generation
- Mixed log dataset generation
- Distributed trace correlation
- Trace-level statistical analysis
- Service interaction graph construction
- Failure propagation analysis
- Breadth-First Search (BFS) graph traversal
- Graph-based evidence extraction
- Hybrid root cause candidate ranking
- Explainable evidence-based scoring
- Unified incident investigation engine
- REST API integration
- Automated unit and integration testing

## System Architecture

```mermaid
flowchart TD
    A[Incident Simulator] --> B[Mixed Log Dataset]
    N[Background Noise Generator] --> B
    B --> C[Unified Investigation Engine]
    C --> D[Trace Correlation and Analysis]
    C --> E[Service Graph Construction]
    C --> F[Failure Propagation Analysis]
    C --> G[Root Cause Ranking]
    E --> H[Graph Evidence Extraction]
    H --> G
    D --> I[Investigation Summary]
    E --> I
    F --> I
    G --> I
    I --> J[FastAPI REST API]
    J -. Planned .-> K[Frontend Dashboard]
```

## Supported Incident Scenarios

| Scenario | Description |
|---|---|
| Database Failure | Database connectivity failure |
| Payment Failure | External payment provider failure |
| API Timeout | Service latency and request timeout |
| Authentication Failure | Expired authentication token |
| Successful Request | Normal application operation |

## Root Cause Ranking

The current investigation engine combines multiple
forms of evidence to rank potential root causes:

- Earliest abnormal signal
- First reported error
- Direct failure indicators
- Performance degradation indicators
- Error and warning frequency
- Cross-service error references
- Graph reachability
- Subsequent error propagation
- Generic gateway error penalties

Each candidate includes its score, supporting evidence,
graph evidence, and ranking explanations.

The current scoring mechanism is heuristic-based.
Scores are not calibrated probabilities.

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core backend development |
| FastAPI | REST API development |
| Uvicorn | ASGI application server |
| Pytest | Automated testing |
| Graph Algorithms | Service interaction analysis |
| Git | Version control |
| GitHub | Source code management |

## Project Structure

```text
roottrace-ai/
├── simulator/
│   ├── __init__.py
│   ├── log_generator.py
│   ├── incident_simulator.py
│   ├── scenario_registry.py
│   ├── time_utils.py
│   ├── noise_generator.py
│   └── dataset_generator.py
├── investigation/
│   ├── __init__.py
│   ├── trace_correlator.py
│   ├── trace_summarizer.py
│   ├── trace_analyzer.py
│   ├── service_graph.py
│   ├── failure_propagation.py
│   ├── graph_evidence.py
│   ├── root_cause_ranker.py
│   └── investigation_engine.py
├── tests/
├── main.py
├── requirements.txt
├── .gitignore
└── README.md
```

## Installation

Clone the repository:

```bash
git clone https://github.com/Dharshinivadivelan/roottrace-ai.git
cd roottrace-ai
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment on Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
python -m pip install -r requirements.txt
```
Start the backend server:

```bash
python -m uvicorn main:app --reload
```

## API Documentation

Swagger UI:

http://127.0.0.1:8000/docs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Application status |
| GET | /scenarios | Available incident scenarios |
| GET | /simulate/{scenario_name} | Generate incident logs |
| GET | /dataset/{scenario_name} | Generate mixed logs |
| GET | /analyze/{scenario_name} | Analyze distributed traces |
| GET | /investigate/{scenario_name} | Perform complete investigation |

## Example Investigation

```text
GET /investigate/database_failure?noise_count=20
```

Expected investigation summary:

| Metric | Result |
|---|---|
| Investigation Status | FAILURE_DETECTED |
| Total Logs | 25 |
| Total Traces | 21 |
| Failed Traces | 1 |
| Top Root Cause Candidate | database-service |
| Evidence Score | 105 |

## Automated Testing

Run the complete test suite:

```bash
python -m pytest -q
```

Check dependency health:

```bash
python -m pip check
```

The test suite covers log generation, incident simulation,
trace correlation, graph traversal, failure propagation,
root cause ranking, investigation workflows, API validation,
and backward compatibility.

## Current Limitations

- Investigation currently uses synthetic incident logs.
- Service graphs represent observed service transitions,
  not confirmed causal dependencies.
- Root cause ranking uses heuristic evidence scoring.
- External log ingestion is not yet implemented.
- Machine learning and AI agent integration are planned.
- Investigation results are not yet persistently stored.

## Development Roadmap

- [x] Project initialization
- [x] Incident simulation engine
- [x] Structured log generation
- [x] Mixed dataset generation
- [x] Distributed trace correlation
- [x] Service interaction graph
- [x] Failure propagation analysis
- [x] Hybrid root cause ranking
- [x] Unified investigation engine
- [x] Investigation REST API
- [ ] External log ingestion
- [ ] Log validation and normalization
- [ ] Machine learning anomaly detection
- [ ] AI investigation agents
- [ ] Intelligent incident report generation
- [ ] Investigation history and persistence
- [ ] Interactive frontend dashboard
- [ ] Production deployment

## Project Status

Actively under development.

## Author

Dharshini Vadivelan

AI and Data Science