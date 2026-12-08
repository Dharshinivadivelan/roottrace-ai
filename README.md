# RootTrace AI

### Intelligent Incident Investigation and Root Cause Analysis Platform

RootTrace AI is an intelligent incident investigation platform designed
to analyze distributed application logs, identify abnormal system
behaviour, reconstruct failure propagation, and rank potential root
causes using multiple sources of evidence.

The platform aims to reduce the time and manual effort required to
investigate failures in modern distributed software systems.

> Current development stage: Phase 7 - File-Based Log Upload

---

## Problem Statement

Modern software applications consist of multiple interconnected
services, databases, APIs, and infrastructure components.

When a failure occurs, it can propagate across multiple services,
generating numerous error messages and making it difficult to identify
the original source of the incident.

Traditional troubleshooting approaches require engineers to manually:

- Examine large volumes of application logs.
- Correlate events across multiple services.
- Identify the sequence of failures.
- Distinguish root causes from downstream symptoms.
- Investigate service interactions.
- Determine potential causes of system failures.

RootTrace AI aims to automate and simplify this investigation process
through structured log analysis, trace correlation, graph-based
analysis, evidence-based root cause ranking, and planned machine
learning and AI-assisted investigation capabilities.

---

## Project Objectives

- Automate application incident investigation.
- Correlate distributed application logs.
- Reconstruct incident timelines.
- Identify abnormal application behaviour.
- Analyze interactions between services.
- Reconstruct potential failure propagation paths.
- Rank probable root causes using multiple evidence sources.
- Support external application log ingestion.
- Support file-based incident investigation.
- Provide transparent and explainable investigation results.
- Integrate machine learning and AI agents in future phases.

---

## Key Features

### 1. Incident Simulation

Generates realistic synthetic application incidents involving
multiple interconnected services.

Supported scenarios:

- Database failure
- Payment failure
- API timeout
- Authentication failure
- Successful application request

Each scenario produces structured logs representing application
behaviour and service interactions.

### 2. Dynamic Incident Timelines

- Randomized event durations.
- Realistic timestamp generation.
- Unique trace identifiers.
- Chronologically ordered application events.
- Dynamic incident execution.

### 3. Background Noise Generation

Generates unrelated application logs alongside incident logs to
simulate realistic application environments.

Features include:

- Random background events.
- Multiple application services.
- Informational and warning messages.
- Independent trace identifiers.
- Mixed incident and background datasets.

### 4. Trace Correlation

Groups related application logs using trace identifiers.

- Distributed event correlation.
- Chronological event ordering.
- Trace duration calculation.
- Service participation analysis.
- Identification of uncorrelated logs.

### 5. Trace Analysis

Classifies application traces into three categories:

| Status | Description |
|---|---|
| HEALTHY | Trace contains no warnings or errors |
| WARNING | Trace contains warnings but no errors |
| FAILED | Trace contains one or more errors |

The analysis includes:

- Total trace count.
- Healthy trace count.
- Warning trace count.
- Failed trace count.
- Log severity distribution.
- Trace duration.
- Participating services.

### 6. Service Graph Construction

Constructs a directed graph representing observed chronological
service transitions within correlated application traces.

Features include:

- Service nodes.
- Directed service transitions.
- Weighted graph edges.
- Cross-service interaction analysis.
- Graph-based investigation evidence.

The generated graph represents observed event transitions and should
not be interpreted as a verified distributed call graph.

### 7. Failure Propagation Analysis

Reconstructs the chronological sequence of application errors.

Features include:

- Identification of the first observed error.
- Identification of a potential failure origin.
- Affected service identification.
- Error sequence reconstruction.
- Failure propagation duration.
- Temporal relationship analysis.

### 8. Hybrid Root Cause Analysis

Ranks potential root causes by combining multiple investigation
evidence sources.

The ranking engine uses:

- Temporal evidence.
- Error severity.
- Warning indicators.
- Direct failure indicators.
- Performance degradation indicators.
- Cross-service error references.
- Graph-based evidence.
- Downstream symptom penalties.

Each root cause candidate receives an evidence-based score.

### 9. Unified Investigation Engine

Combines all investigation components into a single processing
pipeline.

The engine generates:

- Unique investigation identifier.
- Investigation timestamp.
- Processing duration.
- Investigation summary.
- Trace analysis.
- Service graph.
- Failure propagation analysis.
- Ranked root cause candidates.

### 10. External Log Ingestion

Supports structured logs from external applications instead of
depending exclusively on simulated incidents.

Features include:

- Structured log schema validation.
- Automatic field normalization.
- Severity normalization.
- Timestamp validation.
- UTC timestamp conversion.
- Batch processing.
- Partial success handling.
- Rejected log reporting.
- Integration with the investigation engine.

### 11. File-Based Log Investigation

Supports uploading JSON application log files for investigation.

Features include:

- Multipart file upload.
- File extension validation.
- File size validation.
- UTF-8 and UTF-8 BOM encoding support.
- JSON syntax validation.
- JSON structure validation.
- Maximum batch size enforcement.
- Automatic log normalization.
- Partial ingestion handling.
- Root cause investigation.
- Structured validation errors.
- File metadata reporting.
- Automated file parser and API testing.

---

## System Architecture

```mermaid
flowchart TD
    A[Incident Simulator] --> D[Structured Application Logs]
    B[External JSON Request] --> E[Log Ingestion Engine]
    C[JSON File Upload] --> F[File Parser]

    F --> G[File Validation]
    G --> H[JSON Parsing]
    H --> E

    E --> I[Log Normalization]
    I --> J[Schema Validation]
    J --> D

    D --> K[Unified Investigation Engine]

    K --> L[Trace Correlation]
    L --> M[Trace Analysis]
    L --> N[Service Graph Construction]
    L --> O[Failure Propagation Analysis]

    M --> P[Hybrid Root Cause Ranking]
    N --> P
    O --> P

    P --> Q[Structured Investigation Report]
```

---

## Investigation Workflow

```text
Application Logs
       |
       v
Log Ingestion and Validation
       |
       v
Log Normalization
       |
       v
Trace Correlation
       |
       v
Trace Analysis
       |
       v
Service Graph Construction
       |
       v
Failure Propagation Analysis
       |
       v
Evidence-Based Root Cause Ranking
       |
       v
Structured Investigation Report
```

---

## Technology Stack

| Component | Technology |
|---|---|
| Programming Language | Python 3.11 |
| Backend Framework | FastAPI |
| API Server | Uvicorn |
| Data Validation | Pydantic |
| File Upload Processing | Python Multipart |
| JSON Parsing | Python Standard Library |
| Graph Analysis | Custom Directed Graph Implementation |
| Root Cause Analysis | Hybrid Evidence-Based Ranking |
| Automated Testing | Pytest |
| API Testing | FastAPI TestClient |
| API Documentation | Swagger UI / OpenAPI |
| Version Control | Git |
| Repository Hosting | GitHub |
| Development Environment | Antigravity IDE |

### Planned Technologies

| Component | Status |
|---|---|
| Machine Learning | Planned |
| AI Investigation Agents | Planned |
| Frontend Dashboard | Planned |
| Persistent Storage | Future Enhancement |
| Cloud Deployment | Planned |

---

## Project Structure

```text
roottrace-ai/
|
├── main.py
├── requirements.txt
├── README.md
├── .gitignore
|
├── simulator/
│   ├── __init__.py
│   ├── log_generator.py
│   ├── time_utils.py
│   ├── incident_simulator.py
│   ├── scenario_registry.py
│   ├── noise_generator.py
│   └── dataset_generator.py
|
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
|
├── ingestion/
│   ├── __init__.py
│   ├── log_schema.py
│   ├── log_normalizer.py
│   ├── ingestion_engine.py
│   ├── external_investigator.py
│   └── file_parser.py
|
├── samples/
│   ├── storage_failure.json
│   ├── memory_exhaustion.json
│   ├── healthy_application.json
│   ├── mixed_logs.json
│   └── empty_logs.json
|
└── tests/
    ├── test_log_generator.py
    ├── test_incident_simulator.py
    ├── test_noise_generator.py
    ├── test_dataset_generator.py
    ├── test_api.py
    ├── test_trace_correlator.py
    ├── test_trace_summarizer.py
    ├── test_trace_analyzer.py
    ├── test_investigation_api.py
    ├── test_service_graph.py
    ├── test_failure_propagation.py
    ├── test_graph_evidence.py
    ├── test_root_cause_ranker.py
    ├── test_investigation_engine.py
    ├── test_unified_investigation_api.py
    ├── test_log_schema.py
    ├── test_log_normalizer.py
    ├── test_ingestion_engine.py
    ├── test_external_investigator.py
    ├── test_external_investigation_api.py
    ├── test_file_parser.py
    └── test_file_upload_api.py
```

---

## Module Overview

### Simulator Module

| File | Responsibility |
|---|---|
| log_generator.py | Generates structured application logs |
| time_utils.py | Generates randomized incident timelines |
| incident_simulator.py | Implements application failure scenarios |
| scenario_registry.py | Registers and executes supported scenarios |
| noise_generator.py | Generates unrelated background logs |
| dataset_generator.py | Combines incident and background logs |

### Investigation Module

| File | Responsibility |
|---|---|
| trace_correlator.py | Groups logs using trace identifiers |
| trace_summarizer.py | Calculates individual trace statistics |
| trace_analyzer.py | Analyzes and classifies correlated traces |
| service_graph.py | Constructs directed service transition graphs |
| failure_propagation.py | Reconstructs chronological error sequences |
| graph_evidence.py | Extracts graph-based ranking evidence |
| root_cause_ranker.py | Scores and ranks root cause candidates |
| investigation_engine.py | Coordinates the investigation pipeline |

### Ingestion Module

| File | Responsibility |
|---|---|
| log_schema.py | Defines and validates the standard log schema |
| log_normalizer.py | Converts alternative log formats into the standard schema |
| ingestion_engine.py | Processes log batches and reports validation results |
| external_investigator.py | Connects external ingestion with incident investigation |
| file_parser.py | Validates and parses uploaded JSON files |

---

## Installation and Setup

### Prerequisites

- Python 3.11 or a compatible Python version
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

### 5. Verify Dependencies

```bash
python -m pip check
```

### 6. Start the Backend Server

```bash
python -m uvicorn main:app --reload
```

The application will be available at:

```text
http://127.0.0.1:8000
```

### Interactive API Documentation

Swagger UI:

```text
http://127.0.0.1:8000/docs
```

ReDoc:

```text
http://127.0.0.1:8000/redoc
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Application health and version information |
| GET | `/scenarios` | Lists supported incident scenarios |
| GET | `/simulate/{scenario_name}` | Generates incident logs |
| GET | `/dataset/{scenario_name}` | Generates incident and background logs |
| GET | `/analyze/{scenario_name}` | Performs trace analysis |
| GET | `/investigate/{scenario_name}` | Executes the unified investigation pipeline |
| POST | `/investigate/logs` | Investigates external structured logs |
| POST | `/investigate/file` | Uploads and investigates a JSON log file |

---

## API Usage Examples

### Application Health Check

```http
GET /
```

Example response:

```json
{
    "project": "RootTrace AI",
    "status": "running",
    "version": "0.1.0"
}
```

### List Supported Scenarios

```http
GET /scenarios
```

Example response:

```json
{
    "total_scenarios": 5,
    "scenarios": [
        "database_failure",
        "payment_failure",
        "api_timeout",
        "authentication_failure",
        "successful_request"
    ]
}
```

### Simulate a Database Failure

```http
GET /simulate/database_failure
```

Generates structured application logs representing a database
connection failure and its downstream effects.

### Generate a Mixed Dataset

```http
GET /dataset/database_failure?noise_count=50
```

Generates incident logs combined with 50 unrelated background logs.

The noise_count parameter supports values from 0 to 1000.

### Analyze Application Traces

```http
GET /analyze/database_failure?noise_count=20
```

Returns trace classifications, trace summaries, severity statistics,
and correlation information.

### Execute a Complete Investigation

```http
GET /investigate/database_failure?noise_count=50
```

Returns a unified investigation containing:

- Investigation summary.
- Trace analysis.
- Service graph.
- Failure propagation information.
- Ranked root cause candidates.

---

## Standard Log Schema

RootTrace AI uses a standardized structured log format.

```json
{
    "timestamp": "2026-12-08T10:00:00Z",
    "trace_id": "incident-001",
    "service": "database-service",
    "level": "ERROR",
    "message": "Database connection failed"
}
```

### Schema Fields

| Field | Type | Required | Description |
|---|---|---|---|
| timestamp | Datetime | Yes | Timezone-aware event timestamp |
| trace_id | String | No | Distributed trace identifier |
| service | String | Yes | Application service name |
| level | String | Yes | Log severity |
| message | String | Yes | Application event description |

### Validation Rules

- Timestamps must contain timezone information.
- Valid timestamps are normalized to UTC.
- Trace identifiers must contain 1 to 128 characters when provided.
- Service names must contain 1 to 100 characters.
- Log messages must contain 1 to 10,000 characters.
- Supported normalized severity levels are INFO, WARNING and ERROR.
- Logs without trace identifiers can be ingested but cannot be
  correlated into distributed traces.
- Empty or invalid required fields are rejected.

---

## Log Normalization

External applications may use different field names and severity
formats.

RootTrace AI converts supported alternative fields into a common
internal representation.

### Supported Field Aliases

| Standard Field | Supported Aliases |
|---|---|
| timestamp | timestamp, time, @timestamp |
| trace_id | trace_id, traceId, traceID |
| service | service, service_name, serviceName |
| level | level, severity, log_level |
| message | message, msg, log_message |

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

Severity normalization is case-insensitive.

Conflicting values supplied through multiple aliases for the same
field are rejected.

Unrecognized external metadata is discarded during normalization.

---

## External Log Investigation

### Endpoint

```http
POST /investigate/logs
```

### Request Body

```json
{
    "logs": [
        {
            "timestamp": "2026-12-08T10:00:00Z",
            "trace_id": "external-001",
            "service": "api-gateway",
            "level": "INFO",
            "message": "Request received"
        },
        {
            "timestamp": "2026-12-08T10:00:01Z",
            "trace_id": "external-001",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed"
        },
        {
            "timestamp": "2026-12-08T10:00:02Z",
            "trace_id": "external-001",
            "service": "api-gateway",
            "level": "ERROR",
            "message": "HTTP 503 Service Unavailable"
        }
    ]
}
```

### External Investigation Pipeline

```mermaid
flowchart TD
    A[External Log Batch] --> B[Batch Validation]
    B --> C[Field Normalization]
    C --> D[Schema Validation]
    D --> E{Valid Log?}

    E -->|Yes| F[Accepted Logs]
    E -->|No| G[Rejected Log Report]

    F --> H[Chronological Sorting]
    H --> I[Investigation Engine]
    I --> J[Investigation Result]

    G --> K[Ingestion Summary]
    F --> K

    K --> L[Unified External Response]
    J --> L
```

### Ingestion Statuses

| Status | Description |
|---|---|
| SUCCESS | All submitted logs were accepted |
| PARTIAL_SUCCESS | Some logs were accepted and some rejected |
| REJECTED | All submitted logs were rejected |
| EMPTY_BATCH | No logs were submitted |

### External Investigation Statuses

| Status | Description |
|---|---|
| SUCCESS | Valid logs were successfully investigated |
| PARTIAL_SUCCESS | Accepted logs were investigated while invalid logs were rejected |
| INGESTION_FAILED | No valid logs were available for investigation |
| NO_DATA | An empty log batch was submitted |

A successful ingestion status indicates successful data processing,
not necessarily a healthy application.

---

## File-Based Log Investigation

RootTrace AI supports uploading structured JSON application log files
for automated incident investigation.

Uploaded logs pass through file validation, parsing, normalization,
schema validation, trace correlation and root cause analysis.

### Endpoint

```http
POST /investigate/file
```

### Request Configuration

| Parameter | Value |
|---|---|
| HTTP Method | POST |
| Content-Type | multipart/form-data |
| Form Field | file |
| Supported Extension | .json |

### Supported JSON Structures

#### Format 1: Direct Log Array

```json
[
    {
        "timestamp": "2026-12-08T10:00:00Z",
        "trace_id": "upload-001",
        "service": "database-service",
        "level": "ERROR",
        "message": "Database connection failed"
    }
]
```

#### Format 2: Wrapped Log Object

```json
{
    "logs": [
        {
            "timestamp": "2026-12-08T10:00:00Z",
            "trace_id": "upload-001",
            "service": "database-service",
            "level": "ERROR",
            "message": "Database connection failed"
        }
    ]
}
```

The wrapped object must contain only the logs field.

### Upload Constraints

| Parameter | Supported Value |
|---|---|
| File Format | JSON |
| Maximum File Size | 5 MiB |
| Maximum File Size in Bytes | 5,242,880 |
| Maximum Log Count | 10,000 |
| Encoding | UTF-8 and UTF-8 BOM |
| Extension Matching | Case-insensitive |
| Permanent File Storage | Not implemented |
| Partial Ingestion | Supported |
| Empty JSON Array | Supported |
| Completely Empty File | Rejected |

### Upload Using Swagger UI

1. Start the backend server.
2. Open the Swagger UI documentation.
3. Locate POST /investigate/file.
4. Select Try it out.
5. Choose a supported JSON file.
6. Click Execute.
7. Examine the ingestion and investigation results.

### Upload Using Windows PowerShell

```powershell
curl.exe -X POST "http://127.0.0.1:8000/investigate/file" -F "file=@samples/storage_failure.json"
```

### Upload Using Linux or macOS

```bash
curl -X POST http://127.0.0.1:8000/investigate/file \
  -F "file=@samples/storage_failure.json"
```

### File Investigation Pipeline

```mermaid
flowchart TD
    A[JSON File Upload] --> B[File Extension Validation]
    B --> C[File Size Validation]
    C --> D[UTF-8 Decoding]
    D --> E[JSON Parsing]
    E --> F[JSON Structure Validation]
    F --> G[Batch Size Validation]
    G --> H[Log Ingestion Engine]
    H --> I[Log Normalization]
    I --> J[Schema Validation]
    J --> K[Trace Correlation]
    K --> L[Trace Analysis]
    K --> M[Service Graph]
    K --> N[Failure Propagation]
    L --> O[Root Cause Ranking]
    M --> O
    N --> O
    O --> P[Investigation Report]
```

### File Response Metadata

Each successfully processed file request includes file metadata.

Example metadata:

```json
{
    "filename": "storage_failure.json",
    "size_bytes": 1085,
    "total_logs": 5,
    "format": "json"
}
```

The response also contains:

- Source identifier.
- External investigation status.
- Processing duration.
- Ingestion summary.
- Rejected log details.
- Investigation results.

The external investigation processing duration does not represent
the complete HTTP upload and file parsing latency.

### File Validation Errors

| HTTP Status | Error Code | Description |
|---|---|---|
| 400 | EMPTY_FILE | Uploaded file contains no bytes |
| 400 | INVALID_ENCODING | File is not valid UTF-8 |
| 400 | INVALID_JSON | JSON parsing failed |
| 413 | FILE_TOO_LARGE | File exceeds the maximum size |
| 415 | UNSUPPORTED_FILE_FORMAT | File extension is not supported |
| 422 | MISSING_LOGS_FIELD | Required logs field is missing |
| 422 | INVALID_JSON_STRUCTURE | JSON structure is unsupported |
| 422 | INVALID_LOGS_TYPE | Logs field is not an array |
| 422 | BATCH_LIMIT_EXCEEDED | File contains more than 10,000 logs |

Missing multipart file fields are handled automatically by FastAPI
request validation with HTTP status 422.

### Example Validation Error

```json
{
    "detail": {
        "error_code": "FILE_TOO_LARGE",
        "message": "File size cannot exceed 5 MB"
    }
}
```

### Empty Dataset vs Empty File

| Parameter | Empty Dataset | Empty File |
|---|---|---|
| Content | [] | No content |
| Valid JSON | Yes | No |
| HTTP Status | 200 | 400 |
| Result | NO_DATA | EMPTY_FILE |

---

## Sample Investigation Datasets

The samples directory contains synthetic demonstration datasets
for testing the file upload and investigation pipeline.

| Dataset | Description | Expected Result |
|---|---|---|
| storage_failure.json | Cloud storage connection failure | FAILURE_DETECTED |
| memory_exhaustion.json | Application memory exhaustion using alternative log fields | FAILURE_DETECTED |
| healthy_application.json | Successful application execution | HEALTHY |
| mixed_logs.json | Combination of valid and invalid logs | PARTIAL_SUCCESS |
| empty_logs.json | Empty JSON log array | NO_DATA |

These datasets are designed for demonstrations, integration testing
and future frontend development.

They are synthetic examples and are not collected production logs.

---

## Hybrid Root Cause Ranking

RootTrace AI uses a multi-evidence ranking mechanism to identify
potential root causes of failed application traces.

Unlike an approach that simply selects the first error message,
the ranking engine evaluates multiple investigation signals.

### Evidence Sources

| Evidence | Purpose |
|---|---|
| Temporal Evidence | Identifies early abnormal behaviour |
| First Error Evidence | Identifies the earliest observed error |
| Direct Failure Evidence | Detects explicit failure indicators |
| Performance Evidence | Detects latency and degradation indicators |
| Severity Evidence | Evaluates warning and error events |
| Cross-Service Evidence | Identifies references to failing services |
| Graph Evidence | Evaluates reachable downstream error services |
| Symptom Penalty | Reduces scores for generic downstream HTTP errors |

### Evidence Scoring

| Evidence | Score |
|---|---:|
| Earliest abnormal event | +30 |
| First error event | +25 |
| Direct failure indicator | +30 |
| Performance degradation indicator | +25 |
| Error event | +10 per event, maximum +30 |
| Warning event | +5 per event, maximum +10 |
| Referenced by another service's error | +20 |
| Graph-based downstream evidence | +5 per service, maximum +15 |
| Generic HTTP 500, 502, 503 or 504 symptom | -20 |

### Direct Failure Indicators

Examples include:

- Connection failed
- Connection timeout
- Connection refused
- Out of memory
- Disk full
- Deadlock
- Crashed
- Resource exhausted

### Performance Degradation Indicators

Examples include:

- Latency exceeds
- High latency
- Slow response
- Response delayed
- Performance degradation

### Ranking Method

```text
hybrid_evidence_v1
```

### Example Root Cause Ranking

For the synthetic storage failure dataset:

| Rank | Service | Evidence Score |
|---:|---|---:|
| 1 | storage-service | 125 |
| 2 | upload-service | 15 |
| 3 | api-gateway | -10 |

The storage service receives the highest score because it exhibits
early failure evidence, a direct connection failure, cross-service
references and graph-based downstream error evidence.

The API gateway receives a lower score because its HTTP 503 error
is consistent with a downstream symptom.

### Important Interpretation

Root cause scores are evidence-based ranking values.

They are not:

- Confidence percentages.
- Statistically calibrated probabilities.
- Proof of causality.
- Predictions generated by a trained machine learning model.

Scores may exceed 100 or become negative depending on the available
evidence.

---

## Investigation Statuses

| Status | Description |
|---|---|
| NO_DATA | No logs were available |
| INSUFFICIENT_DATA | Logs exist but no correlated traces are available |
| FAILURE_DETECTED | One or more failed traces were identified |
| INCOMPLETE_DATA | Some logs could not be correlated and no failed trace was identified |
| WARNING_DETECTED | Warning traces were identified without higher-priority conditions |
| HEALTHY | No failures, warnings or incomplete correlation conditions were identified |

Investigation statuses follow a defined priority order to ensure
that important failure conditions are reported consistently.

---

## Example Incident Investigation

### Scenario: Cloud Storage Failure

An application receives a file upload request.

The upload service attempts to communicate with a cloud storage
service. The storage connection fails, causing the upload service
and API gateway to report errors.

### Incident Timeline

```text
API Gateway
    |
    | File upload request received
    v
Upload Service
    |
    | Uploading file to cloud storage
    v
Storage Service
    |
    | ERROR: Storage connection failed
    v
Upload Service
    |
    | ERROR: Upload failed
    v
API Gateway
    |
    | ERROR: HTTP 503 Service Unavailable
```

### Investigation Outcome

| Parameter | Result |
|---|---|
| Total Logs | 5 |
| Accepted Logs | 5 |
| Rejected Logs | 0 |
| Acceptance Rate | 100% |
| Correlated Traces | 1 |
| Failed Traces | 1 |
| Participating Services | 3 |
| Potential Root Cause | storage-service |
| Root Cause Evidence Score | 125 |
| Failure Propagation Duration | 2000 ms |
| Investigation Status | FAILURE_DETECTED |

This example demonstrates how the investigation engine distinguishes
a potential original failure from downstream application symptoms.

---

## Automated Testing

RootTrace AI includes automated unit tests and API integration tests
to verify individual modules and complete investigation workflows.

### Testing Framework

- Pytest
- FastAPI TestClient
- Parameterized testing
- Boundary value testing
- Integration testing
- Regression testing

### Test Coverage Areas

#### Incident Simulation

- Structured log generation.
- Trace identifier generation.
- Incident scenario execution.
- Randomized timelines.
- Background noise generation.
- Mixed dataset generation.

#### Investigation Engine

- Trace correlation.
- Trace summarization.
- Trace classification.
- Service graph construction.
- Failure propagation analysis.
- Graph-based evidence extraction.
- Root cause ranking.
- Unified investigation processing.

#### External Log Ingestion

- Schema validation.
- Field alias normalization.
- Severity normalization.
- Timestamp normalization.
- Invalid log rejection.
- Partial ingestion.
- Batch size validation.
- External investigation integration.

#### File Parser

- Supported and unsupported file extensions.
- File size validation.
- UTF-8 and UTF-8 BOM decoding.
- Invalid encoding rejection.
- Malformed JSON rejection.
- JSON structure validation.
- Maximum log count validation.

#### File Upload API

- Successful direct-array uploads.
- Successful wrapped-object uploads.
- File metadata reporting.
- Alternative log field normalization.
- Root cause identification.
- Failure propagation analysis.
- Healthy application investigation.
- Partial ingestion.
- Empty dataset handling.
- Empty file rejection.
- Unsupported file formats.
- Malformed JSON rejection.
- Invalid encoding rejection.
- Invalid JSON structures.
- Maximum file size boundaries.
- Maximum batch size boundaries.
- Missing file validation.
- Unsupported HTTP method validation.

### Run the Complete Test Suite

```bash
python -m pytest -q
```

### Run Tests with Detailed Output

```bash
python -m pytest -v
```

### Run Investigation Engine Tests

```bash
python -m pytest tests/test_investigation_engine.py -v
```

### Run External Ingestion Tests

```bash
python -m pytest tests/test_ingestion_engine.py -v
```

### Run File Parser Tests

```bash
python -m pytest tests/test_file_parser.py -v
```

### Run File Upload API Tests

```bash
python -m pytest tests/test_file_upload_api.py -v
```

### Verify Dependency Compatibility

```bash
python -m pip check
```

---

## Design Principles

### Modularity

Each component is implemented as an independent module with a
specific responsibility.

### Explainability

Root cause candidates are ranked using identifiable investigation
evidence instead of unexplained predictions.

### Extensibility

The architecture supports future integration of machine learning,
AI agents, additional log formats and external monitoring systems.

### Data Validation

External data is normalized and validated before investigation.

### Fault Tolerance

Invalid individual logs can be rejected while valid logs continue
through the investigation pipeline.

### Reproducible Testing

Synthetic datasets and automated tests support repeatable
investigation scenarios.

### Separation of Concerns

Incident simulation, ingestion, investigation and API handling are
maintained as separate architectural components.

---

## Project Differentiation

RootTrace AI is designed as an incident investigation platform
rather than a simple log viewer or general-purpose chatbot.

| Basic Log Analysis Approach | RootTrace AI |
|---|---|
| Displays application logs | Correlates and investigates application events |
| Searches error keywords | Combines multiple investigation evidence sources |
| Identifies individual errors | Reconstructs chronological failure sequences |
| Treats logs independently | Groups related events using trace identifiers |
| Limited service context | Constructs directed service transition graphs |
| Selects obvious error messages | Ranks potential root causes and downstream symptoms |
| Requires manual troubleshooting | Produces structured investigation results |

The project's focus is the integration of multiple investigation
techniques into a modular and explainable processing pipeline.

These capabilities are not claimed to be individually novel or
superior to established enterprise observability platforms without
comparative evaluation.

---

## Current Limitations

RootTrace AI is currently under active development.

Known limitations include:

- The incident simulator uses synthetic application scenarios.
- Real-world production log evaluation has not yet been completed.
- External ingestion currently requires structured log data.
- File uploads currently support JSON only.
- CSV, JSONL and unstructured text logs are not yet supported.
- Trace correlation depends on available trace identifiers.
- Missing trace identifiers limit distributed investigation.
- Service graphs represent observed chronological transitions,
  not verified service call relationships.
- Failure propagation is inferred from observed error sequences.
- Root cause ranking uses predefined evidence weights.
- Evidence scores are not statistically calibrated probabilities.
- Strict JSON parsing requires additional hardening, including
  handling duplicate keys, non-standard numeric constants and
  unusually large integer values.
- Application-level file size validation does not replace
  production-level HTTP request-size protection.
- Persistent investigation storage is not implemented.
- Authentication and authorization are not implemented.
- Sensitive log redaction is not implemented.
- Real-time streaming log ingestion is not implemented.
- Machine learning anomaly detection is not yet implemented.
- AI investigation agents are not yet implemented.
- Frontend investigation dashboard is not yet implemented.
- Public cloud deployment is not yet completed.

---

## Development Roadmap

### Phase 1 - Project Initialization

- [x] Python development environment
- [x] FastAPI backend initialization
- [x] Git repository setup
- [x] GitHub repository setup
- [x] Initial project documentation

### Phase 2 - Incident Simulation and Structured Logging

- [x] Structured log generation
- [x] Unique trace identifiers
- [x] Application incident scenarios
- [x] Randomized incident timelines
- [x] Background noise generation
- [x] Mixed dataset generation
- [x] Simulation API endpoints

### Phase 3 - Trace Correlation and Analysis

- [x] Distributed log correlation
- [x] Chronological event ordering
- [x] Trace summarization
- [x] Trace classification
- [x] Trace analysis API

### Phase 4 - Service Graph and Failure Propagation

- [x] Service node identification
- [x] Directed graph construction
- [x] Weighted service transitions
- [x] Failure origin candidate identification
- [x] Affected service analysis
- [x] Failure propagation reconstruction

### Phase 5 - Hybrid Root Cause Analysis

- [x] Temporal evidence extraction
- [x] Error severity analysis
- [x] Direct failure indicator analysis
- [x] Performance degradation indicators
- [x] Cross-service evidence extraction
- [x] Graph-based evidence extraction
- [x] Downstream symptom penalties
- [x] Root cause ranking
- [x] Unified investigation engine

### Phase 6 - External Log Ingestion

- [x] Standard log schema
- [x] Field alias normalization
- [x] Severity normalization
- [x] Timestamp validation
- [x] Batch ingestion
- [x] Partial success handling
- [x] External investigation API
- [x] Automated ingestion tests

### Phase 7 - File-Based Log Upload

- [x] Multipart upload support
- [x] File extension validation
- [x] File size validation
- [x] JSON parsing
- [x] Encoding validation
- [x] JSON structure validation
- [x] Maximum batch size validation
- [x] File investigation API
- [x] Sample investigation datasets
- [x] Manual file upload testing
- [x] Automated file parser test implementation
- [x] Automated file upload API test implementation
- [ ] Final regression verification

### Phase 8 - Machine Learning Anomaly Detection

- [ ] Historical behaviour dataset generation
- [ ] Feature engineering
- [ ] Baseline behaviour modelling
- [ ] Anomaly detection model selection
- [ ] Model training
- [ ] Model evaluation
- [ ] Anomaly scoring
- [ ] Model persistence
- [ ] Investigation engine integration

### Phase 9 - AI Investigation Agents

- [ ] Investigation agent architecture
- [ ] Evidence collection tools
- [ ] Investigation planning
- [ ] Context-aware evidence analysis
- [ ] Root cause explanation generation
- [ ] Recommended remediation suggestions
- [ ] Investigation report generation
- [ ] Evidence-grounded agent evaluation

### Phase 10 - Frontend Investigation Dashboard

- [ ] Application dashboard
- [ ] Incident simulation interface
- [ ] External log input interface
- [ ] JSON file upload interface
- [ ] Interactive incident timeline
- [ ] Service graph visualization
- [ ] Root cause ranking visualization
- [ ] Anomaly detection visualization
- [ ] AI investigation reports

### Phase 11 - Live Deployment

- [ ] Production configuration
- [ ] Environment variable management
- [ ] Security hardening
- [ ] Backend deployment
- [ ] Frontend deployment
- [ ] Production API integration
- [ ] Performance evaluation
- [ ] End-to-end testing
- [ ] Live application demonstration

---

## Future Enhancements

- Real-time log streaming.
- Integration with observability platforms.
- Historical incident storage.
- Multi-incident correlation.
- Incident similarity analysis.
- Advanced anomaly detection.
- Adaptive root cause ranking.
- Additional structured and unstructured log formats.
- Distributed tracing integration.
- Service dependency discovery.
- Sensitive log redaction.
- Automated remediation recommendations.
- Incident investigation report export.
- Authentication and role-based access control.
- Production monitoring and alerting.

---

## Repository

GitHub:

https://github.com/Dharshinivadivelan/roottrace-ai

---

## Author

**Dharshini Vadivelan**

Artificial Intelligence and Data Science

Project: RootTrace AI

Domain: Artificial Intelligence, Machine Learning, Software
Engineering, Distributed Systems and Intelligent Incident
Investigation

---

## Project Status

RootTrace AI is under active development.

The current backend supports incident simulation, structured log
generation, distributed trace correlation, service graph construction,
failure propagation analysis, hybrid root cause ranking, external
log ingestion and JSON file-based investigation.

The next major development phase focuses on integrating machine
learning-based anomaly detection into the existing investigation
architecture.

---

**RootTrace AI - From Application Failures to Explainable
Investigation Insights.**