"""
Custom DRF exception handler returning clean, consistent JSON error payloads.
"""
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    """Wrap DRF errors with a consistent `detail` and `errors` structure."""
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        payload = {"detail": str(data["detail"]), "errors": None}
    elif isinstance(data, dict):
        first_msg = next(iter(data.values()), "Validation error")
        if isinstance(first_msg, list) and first_msg:
            first_msg = str(first_msg[0])
        payload = {"detail": str(first_msg), "errors": data}
    elif isinstance(data, list):
        payload = {"detail": str(data[0]) if data else "Request failed", "errors": data}
    else:
        payload = {"detail": str(data), "errors": None}

    response.data = payload
    return response
