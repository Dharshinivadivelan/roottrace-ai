from fastapi import FastAPI
from simulator.incident_simulator import simulate_database_failure


app = FastAPI(title="RootTrace AI")


@app.get("/")
def home():
    return {
        "project": "RootTrace AI",
        "status": "running",
        "version": "0.1.0"
    }


@app.get("/simulate/database-failure")
def database_failure():
    logs = simulate_database_failure()

    return {
        "incident_type": "database_failure",
        "total_logs": len(logs),
        "logs": logs
    }