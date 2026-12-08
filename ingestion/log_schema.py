from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class LogEntry(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    timestamp: datetime

    trace_id: str | None = Field(
        default=None,
        min_length=1,
        max_length=128
    )

    service: str = Field(
        min_length=1,
        max_length=100
    )

    level: Literal["INFO", "WARNING", "ERROR"]

    message: str = Field(
        min_length=1,
        max_length=10000
    )

    @field_validator("timestamp")
    @classmethod
    def validate_timestamp(cls, value: datetime) -> datetime:

        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError(
                "Timestamp must include timezone information"
            )

        return value.astimezone(timezone.utc)

    @field_validator("level", mode="before")
    @classmethod
    def normalize_level(cls, value):

        if isinstance(value, str):
            return value.strip().upper()

        return value