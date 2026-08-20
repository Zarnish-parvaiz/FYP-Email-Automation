from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.routes import auth, integrations, tickets, users
from app.core.config import settings


app = FastAPI(
    title="SmartQuery API",
    description="Smart Query Routing and Email Automation System",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/v1")
app.include_router(users.router, prefix="/api/v1")
app.include_router(tickets.router, prefix="/api/v1")
app.include_router(integrations.router, prefix="/api/v1")


@app.get("/")
def root():
    return {
        "message": "SmartQuery backend is running",
        "status": "success",
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}