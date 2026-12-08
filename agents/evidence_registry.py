import hashlib
import json

from agents.agent_schema import (
    Evidence,
    EvidenceType,
)

from agents.investigation_state import (
    InvestigationState,
)


def generate_evidence_fingerprint(
    evidence: Evidence,
) -> str:

    payload = {
        "evidence_type": evidence.evidence_type.value,
        "source": evidence.source,
        "description": evidence.description,
        "service": evidence.service,
        "trace_id": evidence.trace_id,
        "details": evidence.details,
    }

    serialized = json.dumps(
        payload,
        sort_keys=True,
        ensure_ascii=False,
        separators=(",", ":"),
        allow_nan=False,
    )

    return hashlib.sha256(
        serialized.encode("utf-8")
    ).hexdigest()


class EvidenceRegistry:

    def __init__(
        self,
        state: InvestigationState,
    ):

        self.state = state

    def register(
        self,
        evidence: Evidence,
    ) -> tuple[Evidence, bool]:

        fingerprint = generate_evidence_fingerprint(
            evidence
        )

        for existing in self.state.evidence:

            existing_fingerprint = (
                generate_evidence_fingerprint(
                    existing
                )
            )

            if existing_fingerprint == fingerprint:

                return (
                    existing.model_copy(deep=True),
                    False,
                )

        self.state.add_evidence(evidence)

        return (
            evidence.model_copy(deep=True),
            True,
        )

    def get_by_id(
        self,
        evidence_id: str,
    ) -> Evidence | None:

        evidence = self.state.get_evidence(
            evidence_id
        )

        if evidence is None:

            return None

        return evidence.model_copy(deep=True)

    def get_all(self) -> list[Evidence]:

        return [
            evidence.model_copy(deep=True)
            for evidence in self.state.evidence
        ]

    def filter(
        self,
        evidence_type: EvidenceType | None = None,
        service: str | None = None,
        trace_id: str | None = None,
        source: str | None = None,
    ) -> list[Evidence]:

        results = []

        if evidence_type is not None:

            evidence_type = EvidenceType(
                evidence_type
            )

        for evidence in self.state.evidence:

            if (
                evidence_type is not None
                and evidence.evidence_type
                != evidence_type
            ):

                continue

            if (
                service is not None
                and evidence.service != service
            ):

                continue

            if (
                trace_id is not None
                and evidence.trace_id != trace_id
            ):

                continue

            if (
                source is not None
                and evidence.source != source
            ):

                continue

            results.append(
                evidence.model_copy(deep=True)
            )

        return results

    def get_by_type(
        self,
        evidence_type: EvidenceType,
    ) -> list[Evidence]:

        return self.filter(
            evidence_type=evidence_type
        )

    def get_by_service(
        self,
        service: str,
    ) -> list[Evidence]:

        return self.filter(service=service)

    def get_by_trace(
        self,
        trace_id: str,
    ) -> list[Evidence]:

        return self.filter(trace_id=trace_id)

    def get_by_source(
        self,
        source: str,
    ) -> list[Evidence]:

        return self.filter(source=source)

    def search(
        self,
        keyword: str,
    ) -> list[Evidence]:

        keyword = keyword.strip().casefold()

        if not keyword:

            return []

        results = []

        for evidence in self.state.evidence:

            searchable_text = " ".join([
                evidence.description,
                evidence.source,
                evidence.service or "",
                evidence.trace_id or "",
                evidence.evidence_type.value,
                json.dumps(
                    evidence.details,
                    ensure_ascii=False,
                    sort_keys=True,
                ),
            ]).casefold()

            if keyword in searchable_text:

                results.append(
                    evidence.model_copy(deep=True)
                )

        return results

    def get_provenance(
        self,
        evidence_id: str,
    ) -> dict | None:

        evidence = self.get_by_id(
            evidence_id
        )

        if evidence is None:

            return None

        return {
            "evidence_id": evidence.evidence_id,

            "fingerprint": (
                generate_evidence_fingerprint(
                    evidence
                )
            ),

            "evidence_type": (
                evidence.evidence_type.value
            ),

            "source": evidence.source,

            "source_investigation_id": (
                self.state.source_investigation_id
            ),

            "service": evidence.service,

            "trace_id": evidence.trace_id,

            "created_at": (
                evidence.created_at.isoformat()
            ),
        }

    def get_statistics(self) -> dict:

        by_type = {}

        by_service = {}

        by_trace = {}

        by_source = {}

        fingerprints = set()

        for evidence in self.state.evidence:

            evidence_type = (
                evidence.evidence_type.value
            )

            by_type[evidence_type] = (
                by_type.get(evidence_type, 0) + 1
            )

            if evidence.service is not None:

                by_service[evidence.service] = (
                    by_service.get(
                        evidence.service, 0
                    ) + 1
                )

            if evidence.trace_id is not None:

                by_trace[evidence.trace_id] = (
                    by_trace.get(
                        evidence.trace_id, 0
                    ) + 1
                )

            by_source[evidence.source] = (
                by_source.get(evidence.source, 0) + 1
            )

            fingerprints.add(
                generate_evidence_fingerprint(
                    evidence
                )
            )

        total_evidence = len(
            self.state.evidence
        )

        return {
            "total_evidence": total_evidence,

            "unique_evidence": len(fingerprints),

            "duplicate_evidence": (
                total_evidence - len(fingerprints)
            ),

            "evidence_by_type": by_type,

            "evidence_by_service": by_service,

            "evidence_by_trace": by_trace,

            "evidence_by_source": by_source,
        }