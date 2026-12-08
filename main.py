from fastapi import FastAPI

app = FastAPI(title="RootTrace AI")


@app.get("/")
def home():
    return {
        "project": "RootTrace AI",
        "status": "running",
        "version": "0.1.0"
    }