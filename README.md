# RootTrace AI

### AI-Powered Root Cause Analysis and Intelligent Incident Investigation System

![Python](https://img.shields.io/badge/Python-3.11-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-Scikit--Learn-orange)
![Pydantic](https://img.shields.io/badge/Pydantic-Validation-red)
![Pytest](https://img.shields.io/badge/Testing-Pytest-green)
![Status](https://img.shields.io/badge/Status-Active%20Development-yellow)

## Overview

RootTrace AI is an intelligent incident investigation system designed to analyze distributed application logs, reconstruct request execution flows, identify failure propagation patterns, rank potential root causes and detect abnormal application behaviour using machine learning.

Unlike conventional log monitoring systems that primarily focus on error detection, RootTrace AI combines multiple investigation techniques to provide structured, evidence-based insights into application failures and unusual behaviour.

The project aims to reduce manual investigation effort and improve incident understanding through automated analysis, explainable machine learning and intelligent investigation workflows.

---

## Problem Statement

Modern software applications consist of multiple interconnected services. When a failure occurs in one service, its impact can propagate across several dependent services.

Identifying the original cause of an incident becomes challenging because:

- Application logs are distributed across multiple services.
- A single failure can generate numerous downstream errors.
- Error messages do not always reveal the original cause.
- Performance anomalies can occur without explicit error logs.
- Manual log investigation is time-consuming.
- Background application activity can obscure relevant incident evidence.
- Monitoring alerts alone may not explain why an incident occurred.

RootTrace AI addresses these challenges by correlating logs, reconstructing service interactions, analyzing failure propagation, ranking root cause candidates and detecting unusual trace behaviour.

---

## Project Objectives

- Automate distributed application log investigation.
- Correlate logs belonging to individual requests.
- Reconstruct observed service interaction patterns.
- Identify potential failure origins and affected services.
- Rank root cause candidates using multiple evidence sources.
- Detect anomalies without relying exclusively on error logs.
- Provide explainable machine learning predictions.
- Support external application logs and JSON file uploads.
- Generate structured investigation results through REST APIs.
- Establish a foundation for intelligent multi-agent incident investigation.

---

## System Architecture

```text
                 ROOTTRACE AI
                       |
          +------------+------------+
          |            |            |
      Incident      External      JSON File
      Simulator       Logs         Upload
          |            |            |
          +------------+------------+
                       |
             Log Validation and
                Normalization
                       |
              Trace Correlation
                       |
               Trace Analysis
                       |
        +--------------+--------------+
        |              |              |
    Rule-Based     Graph-Based     ML-Based
    Root Cause       Failure        Anomaly
     Analysis      Propagation     Detection
        |              |              |
        +--------------+--------------+
                       |
            Unified Investigation
                    Engine
                       |
              Structured Results
                       |
                 FastAPI REST API
                       |
        +--------------+--------------+
        |                             |
   AI Investigation              Interactive
       Agents                     Dashboard
     (Planned)                    (Planned)
```

---

## Key Features

### 1. Incident Simulation Engine

Generates structured application logs representing realistic distributed application workflows and failure scenarios.

Supported scenarios:

| Scenario | Description |
|---|---|
| Database Failure | Database connectivity or operation failure |
| Payment Failure | Payment processing failure |
| API Timeout | Delayed or unsuccessful service communication |
| Authentication Failure | Authentication or authorization failure |
| Successful Request | Normal application execution |

The simulator generates correlated trace IDs, timestamps, service names, severity levels and application messages.

### 2. Background Noise Generation

Simulates unrelated application activity to create more realistic investigation environments.

Features include:

- Random background log generation
- Informational and warning events
- Independent trace identifiers
- Randomized timestamps
- Configurable noise volume
- Chronologically ordered mixed datasets

### 3. Trace Correlation

Groups distributed application logs using shared trace identifiers.

Trace correlation enables the system to reconstruct individual request execution sequences and distinguish relevant incident logs from unrelated application activity.

### 4. Trace Analysis

Extracts structured information from correlated traces.

Analysis includes:

- Trace duration
- Participating services
- Total log events
- Informational events
- Warning events
- Error events
- Trace classification
- Correlated and uncorrelated log counts

Trace classifications:

| Status | Description |
|---|---|
| HEALTHY | No warning or error events detected |
| WARNING | Warning events detected without errors |
| FAILED | One or more error events detected |

### 5. Service Interaction Graph

Constructs a directed graph representing observed service transitions within correlated traces.

Graph analysis includes:

- Service nodes
- Directed service connections
- Interaction frequency
- Weighted edges
- Observed service relationships

The graph supports investigation of possible service dependencies and failure propagation.

Service transitions are inferred from chronological log sequences and do not independently establish actual service-call causality.

### 6. Failure Propagation Analysis

Analyzes the chronological progression of failures across application services.

The system identifies:

- Initial observed error service
- Subsequent error events
- Potentially affected services
- Failure progression sequence
- Propagation delays
- Observed failure duration

### 7. Hybrid Root Cause Analysis

Ranks potential root cause services using rule-based evidence and graph-based analysis.

Evidence sources include:

| Evidence | Investigation Purpose |
|---|---|
| Earliest Abnormal Event | Identify early indicators of failure |
| First Error Event | Locate the initial observed error |
| Direct Failure Indicators | Identify specific technical failure messages |
| Performance Indicators | Detect performance degradation evidence |
| Error Frequency | Measure repeated failure events |
| Warning Frequency | Identify preceding abnormal behaviour |
| Cross-Service References | Identify services referenced by other errors |
| Graph Reachability | Evaluate potential downstream impact |
| Generic HTTP Error Penalty | Reduce ranking of generic downstream errors |

The system generates ranked root cause candidates with evidence scores and supporting reasons.

Root cause scores represent heuristic evidence strength rather than probabilities or confirmed causal relationships.

### 8. External Log Ingestion

Accepts structured application logs from external sources.

The ingestion pipeline provides:

- Schema validation
- Field alias normalization
- Severity normalization
- Timestamp validation
- UTC timestamp conversion
- Batch size validation
- Partial batch acceptance
- Invalid log rejection
- Structured validation feedback

Supported field aliases:

| Standard Field | Accepted Alternatives |
|---|---|
| timestamp | time, @timestamp |
| trace_id | traceId, traceID |
| service | service_name, serviceName |
| level | severity, log_level |
| message | msg, log_message |

Supported severity normalization:

| Input Severity | Normalized Severity |
|---|---|
| INFO, INFORMATION | INFO |
| WARN, WARNING | WARNING |
| ERR, ERROR, CRITICAL, FATAL | ERROR |

### 9. JSON File Upload Investigation

Allows users to upload application log files directly for investigation.

Supported capabilities:

- JSON file validation
- File extension validation
- File size validation
- UTF-8 decoding
- JSON structure validation
- Batch size enforcement
- External log normalization
- Partial acceptance of valid logs
- Unified incident investigation

Current file restrictions:

| Property | Limit |
|---|---|
| Supported format | JSON |
| Maximum file size | 5 MiB |
| Maximum logs per batch | 10,000 |
| Permanent file storage | Not required |

Supported JSON structures:

Direct log array:

```json
[
  {
    "timestamp": "2026-01-01T10:00:00+00:00",
    "trace_id": "trace-001",
    "service": "database-service",
    "level": "ERROR",
    "message": "Database connection failed"
  }
]
```

Wrapped log array:

```json
{
  "logs": [
    {
      "timestamp": "2026-01-01T10:00:00+00:00",
      "trace_id": "trace-001",
      "service": "database-service",
      "level": "ERROR",
      "message": "Database connection failed"
    }
  ]
}
```

---

## Machine Learning Anomaly Detection

RootTrace AI extends conventional error-based investigation with machine learning to identify unusual application behaviour.

The ML module learns patterns from normal application traces and evaluates incoming traces against the learned baseline.

This enables investigation of abnormal behaviour even when application logs contain no explicit ERROR events.

### Machine Learning Pipeline

```text
Historical Normal Traces
          |
Synthetic Dataset Generation
          |
Trace Feature Extraction
          |
Exploratory Data Analysis
          |
Training / Validation / Testing
          |
Multiple Algorithm Training
          |
Hyperparameter Comparison
          |
Anomaly Threshold Selection
          |
Best Model Selection
          |
Independent Test Evaluation
          |
Model Persistence
          |
Live Anomaly Prediction
          |
Statistical Explanation
          |
Unified Investigation
```

### Normal Application Workflows

The historical baseline generator simulates six normal application workflows:

| Workflow | Description |
|---|---|
| Authentication | User authentication and validation |
| Product Search | Product retrieval and search processing |
| Order Processing | Order creation and inventory verification |
| Payment Processing | Payment validation and transaction processing |
| Report Generation | Analytics and report generation |
| File Upload | File validation and storage operations |

Normal workflows contain randomized durations, event counts, service interactions and occasional non-critical warning events.

### Supported Anomaly Categories

| Anomaly | Description |
|---|---|
| Silent Latency | Unusually long observed trace duration without error logs |
| Excessive Retries | Abnormal repetition of application operations |
| Error Burst | Multiple error events within a trace |
| Warning Spike | Unusually high warning frequency |
| Service Explosion | Unexpected increase in participating services |
| Event Gap Spike | Abnormally long interval between consecutive events |
| Abnormally Short Trace | Unexpectedly short observed trace duration |

### Feature Engineering

Each eligible application trace is represented using twelve numerical features.

| Feature | Description |
|---|---|
| duration_ms | Observed trace duration |
| log_count | Total number of log events |
| service_count | Number of unique services |
| info_count | Number of informational events |
| warning_count | Number of warning events |
| error_count | Number of error events |
| error_ratio | Proportion of error events |
| warning_ratio | Proportion of warning events |
| service_transition_count | Number of observed service transitions |
| max_event_gap_ms | Maximum interval between consecutive events |
| avg_event_gap_ms | Average interval between consecutive events |
| unique_message_ratio | Proportion of unique log messages |

Feature validation ensures consistent severity counts, valid ratios, finite numerical values and valid timing relationships.

Traces containing fewer than two log events are excluded from live ML prediction.

### Machine Learning Algorithms

RootTrace AI compares three anomaly detection algorithms.

#### Isolation Forest

Identifies unusual observations by measuring how easily individual data points can be isolated from normal observations.

#### Local Outlier Factor

Identifies anomalies by comparing the local density of observations with neighbouring observations.

#### One-Class Support Vector Machine

Learns a boundary around normal observations and identifies data points that deviate from learned behaviour.

### Model Comparison

The training pipeline evaluates fourteen model and feature-set configurations.

Two feature sets are supported:

**Full Feature Set**

Uses all twelve extracted features, including severity-based features.

**Behaviour-Only Feature Set**

Uses seven behavioural features:

- Trace duration
- Log count
- Service count
- Service transition count
- Maximum event gap
- Average event gap
- Unique message ratio

The behaviour-only feature set helps evaluate anomaly detection without direct dependence on warning and error counts.

### Dataset Configuration

| Dataset | Normal Traces | Anomalous Traces | Total |
|---|---:|---:|---:|
| Training | 2,000 | 0 | 2,000 |
| Validation | 300 | 210 | 510 |
| Testing | 500 | 350 | 850 |
| **Total** | **2,800** | **560** | **3,360** |

The training dataset contains only normal traces.

Validation data is used for model configuration comparison and threshold selection. The separate testing dataset is used for final performance evaluation.

### Model Selection Strategy

Model configurations are ranked using:

1. Validation F1-score
2. Validation ROC-AUC
3. Lower false positive rate

The selected model is evaluated against the independent synthetic testing dataset.

### Evaluation Metrics

The model evaluation pipeline generates:

- Accuracy
- Precision
- Recall
- F1-score
- ROC-AUC
- Average precision
- False positive rate
- Confusion matrix
- Anomaly-category detection rate
- Error-free anomaly detection rate

Actual evaluation results are generated by the training pipeline and stored in `models/evaluation_report.json`.

### Model Persistence and Management

The selected model is serialized using Joblib.

Model management supports:

- Model artifact loading
- Cached model reuse
- Feature schema version validation
- Feature count validation
- Feature configuration validation
- Threshold validation
- Model metadata retrieval
- Model availability reporting

The system can continue traditional incident investigation when the trained ML model is unavailable.

Only trusted model artifacts should be loaded because Joblib serialization is not safe for untrusted files.

### Live Anomaly Prediction

Incoming traces are converted into numerical feature vectors and evaluated using the trained anomaly detection model.

Prediction results include:

- Trace identifier
- Prediction classification
- Anomaly score
- Decision threshold
- Score margin
- Extracted features
- Error-free anomaly indicator
- Statistical explanation
- Explanation availability status

Supported classifications:

- `NORMAL`
- `ANOMALOUS`

Anomaly scores are model-specific numerical values and do not represent probabilities or confidence percentages.

### Explainable Anomaly Detection

The explanation engine compares observed trace features against statistical boundaries derived from normal training data.

The current implementation uses:

- First percentile as the lower baseline boundary
- Ninety-ninth percentile as the upper baseline boundary
- Median as the central reference value

Each explanation can contain:

| Property | Description |
|---|---|
| Feature | Abnormal feature name |
| Description | Human-readable feature description |
| Observed Value | Actual feature value |
| Baseline Lower | Lower statistical boundary |
| Baseline Upper | Upper statistical boundary |
| Baseline Median | Median normal value |
| Direction | Above or below baseline |
| Deviation Score | Relative deviation magnitude |

Example:

```json
{
  "feature": "duration_ms",
  "description": "Observed trace duration",
  "observed_value": 12000,
  "baseline_lower": 100,
  "baseline_upper": 4500,
  "baseline_median": 850,
  "direction": "ABOVE_BASELINE",
  "deviation_score": 1.704545
}
```

The values above are illustrative.

Statistical indicators provide supporting investigation evidence rather than definitive model attribution or proof of root cause.

---

## Unified Investigation Engine

The unified investigation engine combines:

1. Trace analysis
2. Service interaction graph
3. Failure propagation analysis
4. Hybrid root cause ranking
5. Machine learning anomaly detection

Each investigation generates a unique identifier, execution timestamp, processing duration and structured investigation results.

### Investigation Response Components

| Component | Description |
|---|---|
| investigation_id | Unique investigation identifier |
| investigated_at | Investigation timestamp |
| engine_version | Investigation engine version |
| processing_time_ms | Investigation processing duration |
| summary | Consolidated investigation summary |
| trace_analysis | Request-level trace analysis |
| service_graph | Observed service interaction graph |
| failure_propagation | Failure progression analysis |
| root_cause_ranking | Ranked potential root causes |
| anomaly_detection | Machine learning investigation results |

### Combined Investigation Status

| Status | Description |
|---|---|
| HEALTHY | No abnormal behaviour detected by available analysis |
| FAILURE_DETECTED | Explicit application failure detected |
| WARNING_DETECTED | Warning events detected |
| ANOMALIES_DETECTED | Machine learning identified abnormal behaviour |
| INCOMPLETE_DATA | Some logs could not be correlated |
| INSUFFICIENT_DATA | Insufficient trace information |
| ML_ANALYSIS_INCOMPLETE | Machine learning analysis unavailable or insufficient |
| NO_DATA | No application logs provided |

Explicit application failures are not overridden by normal machine learning predictions.

---

## Technology Stack

| Category | Technology |
|---|---|
| Programming Language | Python 3.11 |
| Backend Framework | FastAPI |
| ASGI Server | Uvicorn |
| Data Validation | Pydantic |
| Machine Learning | Scikit-learn |
| Numerical Computing | NumPy |
| Data Processing | Pandas |
| Data Visualization | Matplotlib |
| Model Serialization | Joblib |
| Automated Testing | Pytest |
| API Testing | FastAPI TestClient |
| API Documentation | Swagger UI |
| Version Control | Git |
| Repository Hosting | GitHub |
| Frontend | Planned |
| Cloud Deployment | Planned |

---

## Project Structure

```text
roottrace-ai/
│
├── simulator/
│   ├── __init__.py
│   ├── log_generator.py
│   ├── time_utils.py
│   ├── incident_simulator.py
│   ├── scenario_registry.py
│   ├── noise_generator.py
│   └── dataset_generator.py
│
├── investigation/
│   ├── __init__.py
│   ├── trace_correlator.py
│   ├── trace_summarizer.py
│   ├── trace_analyzer.py
│   ├── service_graph.py
│   ├── failure_propagation.py
│   ├── graph_evidence.py
│   ├── root_cause_ranker.py
│   ├── investigation_status.py
│   └── investigation_engine.py
│
├── ingestion/
│   ├── __init__.py
│   ├── log_schema.py
│   ├── log_normalizer.py
│   ├── ingestion_engine.py
│   ├── external_investigator.py
│   └── file_parser.py
│
├── ml/
│   ├── __init__.py
│   ├── feature_schema.py
│   ├── feature_extractor.py
│   ├── baseline_generator.py
│   ├── anomaly_generator.py
│   ├── dataset_builder.py
│   ├── data_analysis.py
│   ├── anomaly_detector.py
│   ├── model_evaluator.py
│   ├── model_trainer.py
│   ├── model_manager.py
│   ├── anomaly_explainer.py
│   ├── anomaly_analyzer.py
│   ├── baseline_exporter.py
│   └── demo_prediction.py
│
├── datasets/
│   ├── .gitkeep
│   ├── training_dataset.csv
│   ├── validation_dataset.csv
│   ├── testing_dataset.csv
│   └── analysis/
│
├── models/
│   ├── .gitkeep
│   ├── anomaly_model.joblib
│   ├── evaluation_report.json
│   ├── model_comparison.csv
│   └── baseline_statistics.json
│
├── samples/
│   ├── storage_failure.json
│   ├── memory_exhaustion.json
│   ├── healthy_application.json
│   ├── mixed_logs.json
│   └── empty_logs.json
│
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
│   ├── test_external_investigation_api.py
│   ├── test_file_parser.py
│   ├── test_file_upload_api.py
│   ├── test_feature_schema.py
│   ├── test_feature_extractor.py
│   ├── test_dataset_builder.py
│   ├── test_anomaly_analyzer.py
│   └── test_ml_integration.py
│
├── main.py
├── requirements.txt
├── .gitignore
└── README.md
```

Generated datasets, analysis outputs and trained model artifacts are created locally and excluded from Git version control.

---

## Installation and Setup

### Prerequisites

- Python 3.11
- Git
- Python package manager (pip)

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
.venv\Scripts\Activate.ps1
```

Linux or macOS:

```bash
source .venv/bin/activate
```

### 4. Install Dependencies

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### 5. Verify Dependencies

```bash
python -m pip check
```

---

## Machine Learning Setup

Generated model artifacts are not included in the repository. Follow these steps to prepare the machine learning module.

### 1. Generate Training Datasets

```bash
python -m ml.dataset_builder
```

Generated files:

```text
datasets/training_dataset.csv
datasets/validation_dataset.csv
datasets/testing_dataset.csv
```

### 2. Perform Exploratory Data Analysis

```bash
python -m ml.data_analysis
```

The analysis module generates feature statistics, feature distributions and correlation analysis.

### 3. Train and Evaluate Models

```bash
python -m ml.model_trainer
```

The training pipeline:

- Trains multiple anomaly detection algorithms.
- Compares model configurations.
- Evaluates full and behaviour-only feature sets.
- Selects an anomaly decision threshold.
- Identifies the best validation configuration.
- Evaluates the selected model on the testing dataset.
- Saves model artifacts and evaluation results.

### 4. Export Baseline Statistics

For Windows PowerShell:

```powershell
Remove-Item models/baseline_statistics.json -ErrorAction SilentlyContinue
python -m ml.baseline_exporter
```

For Linux or macOS:

```bash
rm -f models/baseline_statistics.json
python -m ml.baseline_exporter
```

Removing the previously generated baseline artifact prevents outdated statistics from being reused after retraining.

### 5. Verify Model Availability

```bash
python -m ml.model_manager
```

### 6. Execute Live Prediction Demo

```bash
python -m ml.demo_prediction
```

### Generated Model Artifacts

| File | Purpose |
|---|---|
| anomaly_model.joblib | Trained model and configuration |
| evaluation_report.json | Model evaluation results |
| model_comparison.csv | Algorithm and configuration comparison |
| baseline_statistics.json | Statistical explanation boundaries |

---

## Running the Application

Start the FastAPI development server:

```bash
python -m uvicorn main:app --reload
```

Application URL:

```text
http://127.0.0.1:8000
```

Interactive Swagger API documentation:

```text
http://127.0.0.1:8000/docs
```

Alternative API documentation:

```text
http://127.0.0.1:8000/redoc
```

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Application status |
| GET | `/scenarios` | List supported incident scenarios |
| GET | `/simulate/{scenario_name}` | Generate incident logs |
| GET | `/dataset/{scenario_name}` | Generate incident and background logs |
| GET | `/analyze/{scenario_name}` | Perform trace analysis |
| GET | `/investigate/{scenario_name}` | Perform unified incident investigation |
| POST | `/investigate/logs` | Investigate external application logs |
| POST | `/investigate/file` | Investigate uploaded JSON log files |
| GET | `/ml/model` | Retrieve trained model information |
| POST | `/ml/analyze` | Perform standalone anomaly detection |

### Application Status

```http
GET /
```

### List Available Scenarios

```http
GET /scenarios
```

### Simulate Database Failure

```http
GET /simulate/database_failure
```

### Generate Mixed Application Logs

```http
GET /dataset/database_failure?noise_count=20
```

### Analyze Application Traces

```http
GET /analyze/database_failure?noise_count=20
```

### Perform Unified Investigation

```http
GET /investigate/database_failure?noise_count=20
```

The unified investigation includes trace analysis, service graph analysis, failure propagation, root cause ranking and machine learning anomaly detection.

### Investigate External Application Logs

```http
POST /investigate/logs
Content-Type: application/json
```

Example request:

```json
{
  "logs": [
    {
      "timestamp": "2026-01-01T10:00:00+00:00",
      "trace_id": "incident-001",
      "service": "api-gateway",
      "level": "INFO",
      "message": "Order request received"
    },
    {
      "timestamp": "2026-01-01T10:00:01+00:00",
      "trace_id": "incident-001",
      "service": "order-service",
      "level": "INFO",
      "message": "Processing order"
    },
    {
      "timestamp": "2026-01-01T10:00:02+00:00",
      "trace_id": "incident-001",
      "service": "database-service",
      "level": "ERROR",
      "message": "Database connection failed"
    },
    {
      "timestamp": "2026-01-01T10:00:03+00:00",
      "trace_id": "incident-001",
      "service": "order-service",
      "level": "ERROR",
      "message": "Order processing failed due to database service"
    },
    {
      "timestamp": "2026-01-01T10:00:04+00:00",
      "trace_id": "incident-001",
      "service": "api-gateway",
      "level": "ERROR",
      "message": "HTTP 503 Service Unavailable"
    }
  ]
}
```

### Upload JSON Log File

```http
POST /investigate/file
Content-Type: multipart/form-data
```

Example using curl:

```bash
curl -X POST "http://127.0.0.1:8000/investigate/file" \
  -F "file=@samples/storage_failure.json"
```

Windows PowerShell:

```powershell
curl.exe -X POST "http://127.0.0.1:8000/investigate/file" -F "file=@samples/storage_failure.json"
```

### Retrieve ML Model Information

```http
GET /ml/model
```

Returns trained model metadata, algorithm information, selected feature set and anomaly threshold.

Returns HTTP 503 when the trained model is unavailable.

### Standalone Anomaly Detection

```http
POST /ml/analyze
Content-Type: application/json
```

Example request containing an unusually long error-free trace:

```json
{
  "logs": [
    {
      "timestamp": "2026-01-01T10:00:00+00:00",
      "trace_id": "latency-001",
      "service": "api-gateway",
      "level": "INFO",
      "message": "Request received"
    },
    {
      "timestamp": "2026-01-01T10:00:15+00:00",
      "trace_id": "latency-001",
      "service": "database-service",
      "level": "INFO",
      "message": "Database operation completed"
    },
    {
      "timestamp": "2026-01-01T10:00:30+00:00",
      "trace_id": "latency-001",
      "service": "api-gateway",
      "level": "INFO",
      "message": "Response returned successfully"
    }
  ]
}
```

The ML engine evaluates the observed trace behaviour against the learned normal baseline.

Actual predictions depend on the selected model and decision threshold.

---

## Example Investigation Workflow

Consider an order processing application consisting of:

```text
API Gateway
     |
Order Service
     |
Database Service
```

A database connection failure may cause the order service to fail, followed by an HTTP 503 response from the API gateway.

A conventional error monitoring system may display multiple service errors without identifying their relationship.

RootTrace AI performs the following investigation:

1. Correlates logs using the request trace identifier.
2. Reconstructs the observed service execution sequence.
3. Identifies the initial observed database error.
4. Analyzes subsequent failures across services.
5. Builds the service interaction graph.
6. Evaluates direct failure messages and cross-service references.
7. Ranks the database service as a potential root cause.
8. Evaluates the trace using the trained ML model.
9. Generates statistical anomaly indicators when applicable.
10. Returns a unified structured investigation report.

The resulting root cause ranking represents an evidence-based hypothesis rather than confirmed causality.

---

## Automated Testing

RootTrace AI includes an extensive automated test suite covering individual components and integrated application workflows.

### Testing Coverage

| Module | Tested Functionality |
|---|---|
| Simulator | Log generation and incident scenarios |
| Noise Generator | Background application activity |
| Dataset Generator | Mixed application datasets |
| Trace Correlation | Trace grouping and ordering |
| Trace Analysis | Trace classification and statistics |
| Service Graph | Nodes, edges and interaction weights |
| Failure Propagation | Failure sequences and affected services |
| Graph Evidence | Graph reachability and evidence scoring |
| Root Cause Ranking | Candidate scoring and ranking |
| Log Schema | Input validation |
| Log Normalization | Field and severity normalization |
| External Ingestion | Batch validation and partial acceptance |
| File Upload | File validation and investigation |
| Feature Schema | Numerical feature consistency |
| Feature Extraction | Trace feature calculation |
| ML Dataset Builder | Dataset generation and separation |
| Anomaly Analyzer | Prediction workflow and model availability |
| ML Integration | API and investigation engine integration |

### Run All Tests

```bash
python -m pytest -q
```

### Run Detailed Tests

```bash
python -m pytest -v
```

### Run ML Integration Tests

```bash
python -m pytest tests/test_ml_integration.py -v
```

### Run Anomaly Analyzer Tests

```bash
python -m pytest tests/test_anomaly_analyzer.py -v
```

### Run Investigation Engine Tests

```bash
python -m pytest tests/test_investigation_engine.py -v
```

### Run Previously Failed Tests

```bash
python -m pytest --lf -q
```

Automated integration tests validate response structures and supported model availability conditions. Actual trained model performance is evaluated separately using the ML evaluation pipeline.

---

## Error Handling

RootTrace AI provides structured error handling for invalid requests, unsupported scenarios, invalid log entries, file validation failures and unavailable ML models.

| HTTP Status | Description |
|---|---|
| 200 | Successful request processing |
| 400 | Invalid file content or encoding |
| 404 | Unsupported incident scenario |
| 413 | Uploaded file exceeds configured size limit |
| 415 | Unsupported file format |
| 422 | Invalid request or unsupported JSON structure |
| 503 | Trained ML model unavailable on model information endpoint |

External log ingestion supports partial acceptance, allowing valid log entries to be investigated even when other entries in the same batch are invalid.

---

## Project Differentiation

RootTrace AI is designed as an investigation-oriented system rather than a standalone log classifier or monitoring dashboard.

| Conventional Log Monitoring | RootTrace AI |
|---|---|
| Individual log inspection | Trace-level investigation |
| Error-based alerts | Error and behavioural anomaly analysis |
| Manual service relationship analysis | Observed service interaction graphs |
| Multiple independent failure alerts | Failure propagation analysis |
| Manual root cause identification | Evidence-based candidate ranking |
| Basic anomaly classification | Statistical anomaly indicators |
| Separate analysis tools | Unified investigation pipeline |

The project's differentiation lies in combining trace correlation, graph-based investigation, heuristic root cause ranking and machine learning within a single structured investigation workflow.

These techniques individually exist in modern observability platforms. The project focuses on their transparent integration, reproducible evaluation and future agent-based investigation rather than claiming that the underlying techniques are entirely novel.

---

## Current Limitations

- Machine learning models are currently trained and evaluated using synthetic application traces.
- Independent real-world validation is required before production use.
- Service interaction graphs are inferred from chronological log transitions.
- Root cause rankings represent heuristic evidence rather than confirmed causality.
- Statistical anomaly indicators are not exact model decision attributions.
- Anomaly scores are not probabilities.
- Observed trace duration does not necessarily represent end-to-end request latency.
- Logs without trace identifiers cannot participate in trace-level correlation.
- Single-event traces are excluded from ML prediction.
- File uploads currently support JSON format only.
- Continuous production log streaming is not yet implemented.
- Production authentication, authorization and infrastructure-level request protection are not yet implemented.
- AI investigation agents and the frontend dashboard are planned enhancements.

---

## Development Roadmap

| Phase | Module | Status |
|---|---|---|
| Phase 1 | Project Initialization and Environment Setup | Implemented |
| Phase 2 | Incident Simulation Engine | Implemented |
| Phase 3 | Trace Correlation and Analysis | Implemented |
| Phase 4 | Service Graph and Failure Propagation | Implemented |
| Phase 5 | Hybrid Root Cause Analysis | Implemented |
| Phase 6 | External Log Ingestion | Implemented |
| Phase 7 | File-Based Log Investigation | Implemented |
| Phase 8 | Machine Learning Anomaly Detection | Implemented – Final Verification |
| Phase 9 | AI Investigation Agents | Upcoming |
| Phase 10 | Interactive Frontend Dashboard | Planned |
| Phase 11 | Cloud Deployment | Planned |

---

## Planned AI Investigation Agents

The next development phase will introduce an intelligent investigation workflow consisting of specialized agents.

| Agent | Planned Responsibility |
|---|---|
| Investigation Coordinator | Coordinate the overall investigation |
| Evidence Collection Agent | Collect and organize relevant evidence |
| Hypothesis Generation Agent | Generate potential root cause hypotheses |
| Hypothesis Verification Agent | Evaluate hypotheses against available evidence |
| Contradiction Detection Agent | Identify conflicting or insufficient evidence |
| Remediation Agent | Recommend corrective actions |
| Report Generation Agent | Generate structured investigation reports |

The planned architecture will prioritize evidence-grounded reasoning, uncertainty reporting and traceable investigation decisions.

---

## Future Enhancements

- Multi-agent investigation orchestration
- Evidence-grounded hypothesis generation
- Automated hypothesis verification
- Contradiction and uncertainty detection
- Intelligent remediation recommendations
- Interactive incident investigation dashboard
- Service interaction graph visualization
- Investigation timeline visualization
- Historical incident comparison
- Real-world application log dataset evaluation
- Continuous log ingestion
- Production security controls
- Containerization
- Cloud deployment

---

## Applications

RootTrace AI is designed as a foundation for:

- Distributed application troubleshooting
- Microservice incident investigation
- Backend application debugging
- DevOps incident analysis
- Site reliability engineering research
- Application performance anomaly detection
- Software observability research
- Intelligent incident management
- AI-assisted technical investigation

---

## Author

**Dharshini Vadivelan**

Artificial Intelligence and Data Science

GitHub: [Dharshinivadivelan](https://github.com/Dharshinivadivelan)

Repository: [RootTrace AI](https://github.com/Dharshinivadivelan/roottrace-ai)

---

## Project Status

RootTrace AI is an actively developed academic and portfolio project focused on intelligent software incident investigation.

The current implementation combines distributed log analysis, trace correlation, graph-based failure investigation, hybrid root cause ranking and explainable machine learning anomaly detection.

Future development will extend the system with intelligent investigation agents, an interactive frontend dashboard and cloud deployment.

---

**RootTrace AI — From Distributed Logs to Evidence-Based Incident Investigation.**