from pydantic import BaseModel, ConfigDict, Field, model_validator


FEATURE_SCHEMA_VERSION = "1.0.0"

FLOAT_TOLERANCE = 1e-6


FEATURE_NAMES = (
    "duration_ms",
    "log_count",
    "service_count",
    "info_count",
    "warning_count",
    "error_count",
    "error_ratio",
    "warning_ratio",
    "service_transition_count",
    "max_event_gap_ms",
    "avg_event_gap_ms",
    "unique_message_ratio",
)


class TraceFeatures(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        frozen=True,
        allow_inf_nan=False,
    )

    trace_id: str = Field(min_length=1, max_length=128)

    duration_ms: float = Field(ge=0)

    log_count: int = Field(ge=1)

    service_count: int = Field(ge=1)

    info_count: int = Field(ge=0)

    warning_count: int = Field(ge=0)

    error_count: int = Field(ge=0)

    error_ratio: float = Field(ge=0, le=1)

    warning_ratio: float = Field(ge=0, le=1)

    service_transition_count: int = Field(ge=0)

    max_event_gap_ms: float = Field(ge=0)

    avg_event_gap_ms: float = Field(ge=0)

    unique_message_ratio: float = Field(gt=0, le=1)

    @model_validator(mode="after")
    def validate_feature_consistency(self):

        severity_total = (
            self.info_count
            + self.warning_count
            + self.error_count
        )

        if severity_total != self.log_count:
            raise ValueError(
                "Severity counts must equal total log count"
            )

        if self.service_count > self.log_count:
            raise ValueError(
                "Service count cannot exceed log count"
            )

        if self.service_transition_count > self.log_count - 1:
            raise ValueError(
                "Service transitions cannot exceed log count minus one"
            )

        expected_error_ratio = (
            self.error_count / self.log_count
        )

        if abs(
            self.error_ratio - expected_error_ratio
        ) > FLOAT_TOLERANCE:
            raise ValueError(
                "Error ratio does not match error count"
            )

        expected_warning_ratio = (
            self.warning_count / self.log_count
        )

        if abs(
            self.warning_ratio - expected_warning_ratio
        ) > FLOAT_TOLERANCE:
            raise ValueError(
                "Warning ratio does not match warning count"
            )

        # Handle floating-point precision differences
        if (
            self.avg_event_gap_ms
            > self.max_event_gap_ms + FLOAT_TOLERANCE
        ):
            raise ValueError(
                "Average event gap cannot exceed maximum event gap"
            )

        if (
            self.max_event_gap_ms
            > self.duration_ms + FLOAT_TOLERANCE
        ):
            raise ValueError(
                "Maximum event gap cannot exceed trace duration"
            )

        expected_avg_gap = (
            self.duration_ms / (self.log_count - 1)
            if self.log_count > 1
            else 0.0
        )

        if abs(
            self.avg_event_gap_ms - expected_avg_gap
        ) > FLOAT_TOLERANCE:
            raise ValueError(
                "Average event gap does not match trace duration"
            )

        if self.log_count == 1:
            if (
                self.duration_ms != 0
                or self.max_event_gap_ms != 0
                or self.avg_event_gap_ms != 0
            ):
                raise ValueError(
                    "Single-event traces must have zero duration and gaps"
                )

        return self

    def to_feature_vector(self) -> list[float]:

        return [
            float(getattr(self, feature_name))
            for feature_name in FEATURE_NAMES
        ]

    def to_feature_dict(self) -> dict:

        return {
            feature_name: getattr(self, feature_name)
            for feature_name in FEATURE_NAMES
        }