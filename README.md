# RootTrace AI

### Intelligent Incident Investigation and Root Cause Analysis Platform

RootTrace AI is a software engineering project designed to
automate incident investigation, identify potential root
causes, and explain failure propagation across distributed
software systems.

The platform supports both simulated incidents and externally
supplied structured application logs through a unified,
evidence-based investigation engine.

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
cause ranking, external log ingestion, and planned
AI-assisted investigation.

## Current Features

### Incident Simulation

- Structured incident log generation
- Dynamic incident simulation
- Randomized incident timelines
- Background noise generation
- Mixed log dataset generation

### Incident Investigation

- Distributed trace correlation
- Trace-level statistical analysis
- Service interaction graph construction
- Failure propagation analysis
- Breadth-First Search (BFS) graph traversal
- Graph-based evidence extraction
- Hybrid root cause candidate ranking
- Explainable evidence-based scoring
- Unified incident investigation engine

### External Log Ingestion

- External structured application log ingestion
- Schema-based validation using Pydantic
- Automatic log field normalization
- Log severity normalization
- Timezone-aware timestamp validation
- UTC timestamp normalization
- Chronological log ordering
- Partial failure handling
- Detailed log rejection reports
- Batch ingestion statistics
- Support for missing trace identifiers
- Maximum batch size of 10,000 logs per request
- End-to-end external incident investigation

### Backend and Testing

- FastAPI REST API integration
- Interactive Swagger API documentation
- Request structure validation
- Automated unit and integration tests
- Boundary value and edge case testing
- Backward compatibility testing

## System Architecture

```mermaid
flowchart TD
    A[Incident Simulator] --> B[Mixed Log Dataset]
    N[Background Noise Generator] --> B

    X[External Application Logs] --> Y[Log Normalization]
    Y --> Z[Schema Validation]
    Z --> V{Log Validity}
    V -->|Valid Logs| W[Accepted Log Dataset]
    V -->|Invalid Logs| R[Rejection Report]

    B --> C[Unified Investigation Engine]
    W --> C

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
    R --> J

    J -. Planned .-> K[Frontend Dashboard]
    C -. Planned .-> L[ML Anomaly Detection]
    C -. Planned .-> M[AI Investigation Agents]
```

## Supported Incident Scenarios

| Scenario | Description |
|---|---|
| Database Failure | Database connectivity failure |
| Payment Failure | External payment provider failure |
| API Timeout | Service latency and request timeout |
| Authentication Failure | Expired authentication token |
| Successful Request | Normal application operation |

## External Log Ingestion

RootTrace AI supports externally supplied structured logs
without requiring predefined simulation scenarios.

External logs are normalized, validated, chronologically
ordered, and passed to the unified investigation engine.

Invalid logs are rejected individually without interrupting
the processing of valid logs.

### External Log Processing Pipeline

```mermaid
flowchart TD
    A[External Log Batch] --> B[API Request Validation]
    B --> C[Field Normalization]
    C --> D[Severity Normalization]
    D --> E[Schema Validation]
    E --> F{Valid Log?}
    F -->|Yes| G[Accepted Logs]
    F -->|No| H[Rejected Logs]
    G --> I[Chronological Ordering]
    I --> J[Unified Investigation Engine]
    J --> K[Investigation Results]
    H --> L[Detailed Rejection Report]
    K --> M[Combined API Response]
    L --> M
```

### Standard Log Schema

| Field | Data Type | Required | Description |
|---|---|---|---|
| timestamp | Datetime | Yes | Timezone-aware event timestamp |
| trace_id | String or null | No | Distributed request identifier |
| service | String | Yes | Service generating the log |
| level | String | Yes | Log severity |
| message | String | Yes | Event description |

### Supported Field Aliases

The normalization engine supports alternative field names
commonly used by different logging systems.

| Standard Field | Supported Alternative Fields |
|---|---|
| timestamp | time, @timestamp |
| trace_id | traceId, traceID |
| service | service_name, serviceName |
| level | severity, log_level |
| message | msg, log_message |

### Severity Normalization

| Input Severity | Normalized Severity |
|---|---|
| INFO | INFO |
| INFORMATION | INFO |
| WARN | WARNING |
| WARNING | WARNING |
| ERR | ERROR |
| ERROR | ERROR |
| CRITICAL | ERROR |
| FATAL | ERROR |

Severity values are normalized without case sensitivity.

### Validation Rules

- Each log entry must be a JSON object.
- Timestamps must contain timezone information.
- Timestamps are normalized to UTC.
- Service names and messages must not be empty.
- Trace identifiers are optional.
- Trace identifiers must not exceed 128 characters.
- Service names must not exceed 100 characters.
- Log messages must not exceed 10,000 characters.
- Conflicting values for alternative fields are rejected.
- Unsupported severity values are rejected.
- Unknown log metadata is discarded during normalization.
- A maximum of 10,000 logs is permitted per request.

### Partial Failure Handling

When a batch contains both valid and invalid logs,
RootTrace AI continues processing the valid entries.

Rejected entries are reported with their original batch
index, error type, and validation details.

### External Investigation Statuses

| Status | Description |
|---|---|
| SUCCESS | All submitted logs were accepted |
| PARTIAL_SUCCESS | Valid logs were processed while invalid logs were rejected |
| INGESTION_FAILED | No valid logs were available for investigation |
| NO_DATA | An empty log batch was submitted |

A successful ingestion status does not necessarily mean
that the investigated application is healthy.

### Ingestion Error Types

| Error Type | Description |
|---|---|
| SCHEMA_VALIDATION_ERROR | Log entry violates the standard schema |
| INVALID_LOG_TYPE | Log entry is not a JSON object |
| NORMALIZATION_ERROR | Conflicting or invalid normalization input |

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

### Evidence Scoring

| Evidence | Score |
|---|---:|
| Earliest abnormal signal | +30 |
| First ERROR reporting service | +25 |
| Direct failure indicator | +30 |
| Performance degradation indicator | +25 |
| ERROR event evidence | +10 per event, maximum +30 |
| WARNING event evidence | +5 per event, maximum +10 |
| Referenced in another service's error | +20 |
| Reachable subsequent error service | +5 per service, maximum +15 |
| Generic HTTP failure signal | -20 |

The final candidate score combines base evidence scoring
and graph-based evidence scoring.

The current scoring mechanism is heuristic-based.
Scores are not calibrated probabilities or confirmed
causal conclusions.

## Investigation Statuses

| Status | Description |
|---|---|
| HEALTHY | No errors or warnings detected in correlated traces |
| WARNING_DETECTED | Warning events detected without correlated errors |
| FAILURE_DETECTED | One or more failed traces detected |
| INCOMPLETE_DATA | Some logs could not be correlated and no correlated failure was detected |
| INSUFFICIENT_DATA | No trace identifiers were available for correlation |
| NO_DATA | No logs were available for investigation |

## Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core backend development |
| FastAPI | REST API development |
| Uvicorn | ASGI application server |
| Pydantic | Schema validation and data normalization |
| Pytest | Automated testing |
| Graph Algorithms | Service interaction and reachability analysis |
| REST API | Backend communication |
| JSON | Structured log exchange |
| Mermaid | Architecture documentation |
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
├── ingestion/
│   ├── __init__.py
│   ├── log_schema.py
│   ├── log_normalizer.py
│   ├── ingestion_engine.py
│   └── external_investigator.py
├── tests/
│   ├── test_log_generator.py
│   ├── test_incident_simulator.py
│   ├── test_noise_generator.py
│   ├── test_dataset_generator.py
│   ├── test_api.py
│   ├── test_trace_correlator.py
│   ├── test_trace_summarizer.py
│   ├── test_trace_analyzer.py
│   ├── test_investigation_api.py
│   ├── test_service_graph.py
│   ├── test_failure_propagation.py
│   ├── test_graph_evidence.py
│   ├── test_root_cause_ranker.py
│   ├── test_investigation_engine.py
│   ├── test_unified_investigation_api.py
│   ├── test_log_schema.py
│   ├── test_log_normalizer.py
│   ├── test_ingestion_engine.py
│   ├── test_external_investigator.py
│   └── test_external_investigation_api.py
├── main.py
├── requirements.txt
├── .gitignore
└── README.md
```

## Installation

### Prerequisites

- Python 3.11 or later
- Git
- pip

### 1. Clone the Repository

```bash
git clone https://github.com/Dharshinivadivelan/roottrace-ai.git
cd roottrace-ai
```

### 2. Create a Virtual Environment

```bash
python -m venv .venv
```

### 3. Activate the Virtual Environment

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

Linux or macOS:

```bash
source .venv/bin/activate
```

### 4. Install Dependencies

```bash
python -m pip install -r requirements.txt
```

### 5. Start the Backend Server

```bash
python -m uvicorn main:app --reload
```

### 6. Access the Application

Backend:

http://127.0.0.1:8000

Swagger UI:

http://127.0.0.1:8000/docs

OpenAPI Schema:

http://127.0.0.1:8000/openapi.json

## API Documentation

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Application status |
| GET | `/scenarios` | Available incident scenarios |
| GET | `/simulate/{scenario_name}` | Generate incident logs |
| GET | `/dataset/{scenario_name}` | Generate mixed logs |
| GET | `/analyze/{scenario_name}` | Analyze distributed traces |
| GET | `/investigate/{scenario_name}` | Perform simulated incident investigation |
| POST | `/investigate/logs` | Validate, normalize, and investigate external application logs |

## Example 1: Simulated Incident Investigation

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

## Example 2: External Log Investigation

**Endpoint**

```text
POST /investigate/logs
```

**Request Body**

```json
{
  "logs": [
    {
      "timestamp": "2026-12-08T10:00:00Z",
      "trace_id": "incident-001",
      "service": "database-service",
      "level": "ERROR",
      "message": "Database connection failed"
    }
  ]
}
```

Expected investigation summary:

| Metric | Result |
|---|---|
| Pipeline Status | SUCCESS |
| Total Received Logs | 1 |
| Accepted Logs | 1 |
| Rejected Logs | 0 |
| Acceptance Rate | 100% |
| Investigation Status | FAILURE_DETECTED |
| Top Root Cause Candidate | database-service |
| Evidence Score | 95 |

## Example 3: Multi-Service External Incident

The following example demonstrates external log
normalization and investigation across multiple services.

```json
{
  "logs": [
    {
      "time": "2026-12-08T10:00:00Z",
      "traceId": "upload-001",
      "service_name": "api-gateway",
      "severity": "info",
      "msg": "File upload request received"
    },
    {
      "time": "2026-12-08T10:00:01Z",
      "traceId": "upload-001",
      "service_name": "upload-service",
      "severity": "info",
      "msg": "Uploading file to cloud storage"
    },
    {
      "time": "2026-12-08T10:00:02Z",
      "traceId": "upload-001",
      "service_name": "storage-service",
      "severity": "fatal",
      "msg": "Storage connection failed"
    },
    {
      "time": "2026-12-08T10:00:03Z",
      "traceId": "upload-001",
      "service_name": "upload-service",
      "severity": "error",
      "msg": "Upload failed because storage-service is unavailable"
    },
    {
      "time": "2026-12-08T10:00:04Z",
      "traceId": "upload-001",
      "service_name": "api-gateway",
      "severity": "error",
      "msg": "HTTP 503 Service Unavailable"
    }
  ]
}
```

### Investigation Results

| Metric | Result |
|---|---|
| Pipeline Status | SUCCESS |
| Accepted Logs | 5 |
| Rejected Logs | 0 |
| Total Traces | 1 |
| Failed Traces | 1 |
| Total Services | 3 |
| Service Graph Edges | 4 |
| Investigation Status | FAILURE_DETECTED |
| Observed Propagation Duration | 2,000 ms |
| Top Root Cause Candidate | storage-service |

### Root Cause Ranking Results

| Rank | Service | Base Score | Graph Score | Final Score |
|---:|---|---:|---:|---:|
| 1 | storage-service | 115 | 10 | 125 |
| 2 | upload-service | 10 | 5 | 15 |
| 3 | api-gateway | -10 | 0 | -10 |

### Observed Failure Propagation

```mermaid
flowchart TD
    A[Storage Service: Connection Failed]
    A -->|1000 ms| B[Upload Service: Upload Failed]
    B -->|1000 ms| C[API Gateway: HTTP 503]
```

The engine ranks storage-service as the strongest root
cause candidate based on temporal, message-level, and
graph-based evidence.

These results demonstrate the investigation engine on a
controlled synthetic external log example.

## Example 4: Partial Failure Handling

```json
{
  "logs": [
    {
      "timestamp": "2026-12-08T10:00:00Z",
      "trace_id": "test-002",
      "service": "database-service",
      "level": "ERROR",
      "message": "Database connection failed"
    },
    {},
    "invalid log"
  ]
}
```

Expected results:

| Metric | Result |
|---|---|
| Pipeline Status | PARTIAL_SUCCESS |
| Total Received Logs | 3 |
| Accepted Logs | 1 |
| Rejected Logs | 2 |
| Acceptance Rate | 33.33% |
| Investigation Status | FAILURE_DETECTED |
| Top Root Cause Candidate | database-service |

Invalid entries are reported separately while the valid
log is investigated successfully.

## API Error Handling

| Condition | HTTP Status | Pipeline Status |
|---|---:|---|
| Valid log batch | 200 | SUCCESS |
| Mixed valid and invalid logs | 200 | PARTIAL_SUCCESS |
| All logs invalid | 200 | INGESTION_FAILED |
| Empty log batch | 200 | NO_DATA |
| Missing logs field | 422 | Request rejected |
| Incorrect batch data type | 422 | Request rejected |
| Unexpected top-level field | 422 | Request rejected |
| Batch exceeds 10,000 logs | 422 | Request rejected |

HTTP 200 indicates that the API processed the request.
The pipeline and investigation statuses describe the
actual processing and diagnostic outcomes.

## Automated Testing

Run the complete test suite:

```bash
python -m pytest -q
```

Run external investigation API tests:

```bash
python -m pytest tests/test_external_investigation_api.py -v
```

Run ingestion engine tests:

```bash
python -m pytest tests/test_ingestion_engine.py -v
```

Check dependency health:

```bash
python -m pip check
```

### Test Coverage Areas

- Structured log generation
- Incident simulation
- Randomized incident timelines
- Background noise generation
- Mixed dataset generation
- Distributed trace correlation
- Trace-level analysis
- Service graph construction
- Graph traversal and reachability
- Failure propagation analysis
- Root cause candidate ranking
- Unified investigation workflows
- External log schema validation
- Log field normalization
- Severity normalization
- Batch ingestion
- Partial failure handling
- Invalid log rejection
- Empty batch handling
- Missing trace identifiers
- API request validation
- Maximum batch size validation
- Backward compatibility

## Current Limitations

- External logs must currently be supplied as structured JSON.
- Direct log file uploads are not yet implemented.
- Trace-based investigation requires trace identifiers.
- Logs without trace identifiers are accepted but excluded
  from trace-based investigation.
- Service graphs represent observed service transitions,
  not confirmed causal dependencies.
- Root cause ranking uses heuristic evidence scoring.
- Root cause scores are not calibrated probabilities.
- Unknown external log metadata is discarded during normalization.
- Duplicate log detection is not yet implemented.
- Maximum batch size is limited to 10,000 logs per request.
- Total request size in bytes is not yet restricted.
- Authentication and authorization are not yet implemented.
- Sensitive log data redaction is not yet implemented.
- Machine learning and AI agent integration are planned.
- Investigation results are not yet persistently stored.
- Real-world diagnostic accuracy and production scalability
  require further evaluation.

## Development Roadmap

### Phase 1: Project Initialization

- [x] Backend project setup
- [x] Python virtual environment
- [x] FastAPI initialization
- [x] Git and GitHub integration

### Phase 2: Incident Simulation

- [x] Incident simulation engine
- [x] Structured log generation
- [x] Dynamic incident scenarios
- [x] Randomized incident timelines
- [x] Background noise generation
- [x] Mixed dataset generation

### Phase 3: Distributed Trace Analysis

- [x] Distributed trace correlation
- [x] Trace summarization
- [x] Trace-level statistical analysis

### Phase 4: Graph-Based Investigation

- [x] Service interaction graph
- [x] Failure propagation analysis
- [x] Graph traversal algorithms
- [x] Graph-based evidence extraction

### Phase 5: Root Cause Analysis

- [x] Hybrid root cause ranking
- [x] Explainable evidence scoring
- [x] Unified investigation engine
- [x] Investigation REST API

### Phase 6: External Log Ingestion

- [x] Standard log schema
- [x] External log validation
- [x] Log field normalization
- [x] Severity normalization
- [x] Batch ingestion engine
- [x] Partial failure handling
- [x] External investigation pipeline
- [x] External investigation REST API
- [x] Automated test implementation

### Phase 7: File-Based Log Upload

- [ ] JSON file upload
- [ ] File format validation
- [ ] File size validation
- [ ] Uploaded log investigation
- [ ] File upload API testing

### Phase 8: Machine Learning

- [ ] Anomaly detection
- [ ] Log pattern analysis
- [ ] Statistical anomaly scoring
- [ ] ML-assisted root cause ranking
- [ ] Model evaluation

### Phase 9: AI Investigation Agents

- [ ] Intelligent investigation agents
- [ ] Evidence-based AI reasoning
- [ ] Intelligent incident report generation
- [ ] Suggested remediation strategies

### Phase 10: Frontend Dashboard

- [ ] Interactive investigation dashboard
- [ ] Log upload interface
- [ ] Service graph visualization
- [ ] Incident timeline visualization
- [ ] Root cause ranking visualization
- [ ] Investigation history and persistence

### Phase 11: Deployment

- [ ] Authentication and authorization
- [ ] Sensitive data protection
- [ ] Production security hardening
- [ ] Performance and scalability testing
- [ ] Cloud backend deployment
- [ ] Frontend deployment
- [ ] Live application demonstration

## Project Status

**Actively under development.**

The current implementation includes incident simulation,
distributed trace analysis, graph-based investigation,
heuristic root cause ranking, external log ingestion,
schema validation, normalization, and REST API integration.

Machine learning, AI-assisted investigation, persistent
storage, frontend visualization, and production deployment
are planned for subsequent development phases.

## Author

**Dharshini Vadivelan**

AI and Data Science