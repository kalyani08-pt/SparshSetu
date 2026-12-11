
import re
import unicodedata

from document_classifier import get_document_label

# ==========================================
# SUPPORTED APPLICATION FIELDS
# ==========================================

SUPPORTED_FIELDS = (
    "name",
    "dob",
    "gender",
    "address",
    "id_number"
)

# ==========================================
# FIELD VALUE NORMALIZATION
# ==========================================

def normalize_value(field, value):

    if value is None:
        return ""

    value = unicodedata.normalize(
        "NFKC",
        str(value)
    )

    value = value.strip().casefold()

    value = re.sub(r"\s+", " ", value)

    if field == "dob":

        value = value.replace("-", "/")

    elif field == "name":

        value = re.sub(
            r"^(?:mr|mrs|ms|miss|dr)\.?\s+",
            "",
            value
        )

    elif field == "address":

        value = re.sub(r"[,.;]", " ", value)

        value = re.sub(r"\s+", " ", value)

    elif field == "id_number":

        value = re.sub(r"\s+", "", value)

    return value.strip()

# ==========================================
# EMPTY APPLICATION STRUCTURE
# ==========================================

def create_empty_fields():

    return {
        field: ""
        for field in SUPPORTED_FIELDS
    }

# ==========================================
# COLLECT FIELD VALUES AND SOURCES
# ==========================================

def collect_field_candidates(documents):

    candidates = {
        field: {}
        for field in SUPPORTED_FIELDS
    }

    document_ids = {}

    for index, document in enumerate(documents):

        document_type = document.get(
            "document_type",
            "unknown"
        )

        source = {
            "document_index": index + 1,
            "document_type": document_type,
            "document_label": get_document_label(
                document_type
            )
        }

        fields = document.get("fields", {})

        for field in SUPPORTED_FIELDS:

            raw_value = fields.get(field)

            if raw_value is None:
                continue

            value = str(raw_value).strip()

            if not value:
                continue

            normalized = normalize_value(
                field,
                value
            )

            if not normalized:
                continue

            if field == "id_number":

                id_key = (
                    document_type,
                    normalized
                )

                if id_key not in document_ids:

                    document_ids[id_key] = {
                        "value": value,
                        "document_type": document_type,
                        "sources": []
                    }

                document_ids[id_key][
                    "sources"
                ].append(source)

            if normalized not in candidates[field]:

                candidates[field][normalized] = {
                    "value": value,
                    "sources": []
                }

            candidates[field][normalized][
                "sources"
            ].append(source)

    return candidates, list(document_ids.values())

# ==========================================
# MERGE DOCUMENT INFORMATION
# ==========================================

def merge_documents(documents):

    if not isinstance(documents, list):

        raise ValueError(
            "Documents must be provided as a list."
        )

    if any(
        not isinstance(document, dict)
        for document in documents
    ):

        raise ValueError(
            "Each document must be a dictionary."
        )

    merged_fields = create_empty_fields()

    field_sources = {}

    conflicts = {}

    candidates, document_ids = (
        collect_field_candidates(documents)
    )

    for field in SUPPORTED_FIELDS:

        values = list(
            candidates[field].values()
        )

        if not values:
            continue

        # A single unique value can be populated.

        if len(values) == 1:

            merged_fields[field] = values[0][
                "value"
            ]

            field_sources[field] = values[0][
                "sources"
            ]

        # Multiple different identifiers require
        # the user to choose the appropriate ID.

        elif field == "id_number":

            merged_fields[field] = ""

        # Conflicting personal information must
        # be reviewed manually.

        else:

            merged_fields[field] = ""

            conflicts[field] = values

    # Detect conflicting identifiers belonging
    # to the same document category.

    id_groups = {}

    for identifier in document_ids:

        document_type = identifier[
            "document_type"
        ]

        id_groups.setdefault(
            document_type,
            []
        ).append(identifier)

    identifier_conflicts = {
        document_type: identifiers
        for document_type, identifiers
        in id_groups.items()
        if len(identifiers) > 1
    }

    requires_id_selection = len(document_ids) > 1

    if requires_id_selection:

        merged_fields["id_number"] = ""

        field_sources.pop("id_number", None)

    missing_fields = [
        field
        for field, value in merged_fields.items()
        if not value
        and field not in conflicts
        and not (
            field == "id_number"
            and requires_id_selection
        )
    ]

    populated_fields = sum(
        bool(value)
        for value in merged_fields.values()
    )

    completeness = round(
        populated_fields /
        len(SUPPORTED_FIELDS) * 100,
        2
    )

    detected_document_types = list(
        dict.fromkeys(
            document.get(
                "document_type",
                "unknown"
            )
            for document in documents
        )
    )

    return {
        "fields": merged_fields,
        "field_sources": field_sources,
        "conflicts": conflicts,
        "document_ids": document_ids,
        "identifier_conflicts": identifier_conflicts,
        "requires_id_selection": requires_id_selection,
        "missing_fields": missing_fields,
        "documents_processed": len(documents),
        "document_types": detected_document_types,
        "completeness": completeness,
        "requires_review": bool(
            conflicts
            or identifier_conflicts
            or requires_id_selection
            or missing_fields
        )
    }