import os
from functools import wraps
from pathlib import Path
from dotenv import load_dotenv
from flask import request, jsonify, g, current_app

from clerk_backend_api import (
    authenticate_request,
    AuthenticateRequestOptions
)

load_dotenv(Path(__file__).resolve().parent / ".env")


def require_auth(func):
    @wraps(func)
    def wrapper(*args, **kwargs):

        secret_key = os.getenv("CLERK_SECRET_KEY")

        jwt_key = os.getenv(
            "CLERK_JWT_KEY", ""
        ).strip().replace("\\n", "\n")

        authorized_parties = [
            origin.strip()
            for origin in os.getenv(
                "CLERK_AUTHORIZED_PARTIES", ""
            ).split(",")
            if origin.strip()
        ]

        if not jwt_key or not authorized_parties:

            current_app.logger.error(
                "Clerk authentication configuration missing"
            )

            return jsonify({
                "success": False,
                "error": "Authentication not configured"
            }), 503

        if not request.headers.get(
            "Authorization", ""
        ).startswith("Bearer "):

            return jsonify({
                "success": False,
                "error": "Authentication required"
            }), 401

        try:
            state = authenticate_request(
                request,
                AuthenticateRequestOptions(
                    secret_key=secret_key,
                    jwt_key=jwt_key,
                    authorized_parties=authorized_parties
                )
            )

            if not state.is_signed_in or not state.payload:

                reason = getattr(state, "reason", None)

                current_app.logger.warning(
                    "Authentication rejected: route=%s reason=%s",
                    request.path,
                    getattr(reason, "name", "UNKNOWN")
                )

                return jsonify({
                    "success": False,
                    "error": "Invalid or expired session"
                }), 401

            if state.payload.get("azp") not in authorized_parties:
                return jsonify({
                    "success": False,
                    "error": "Unauthorized application origin"
                }), 401

            user_id = state.payload.get("sub")

            if not isinstance(user_id, str) or not user_id:
                raise ValueError("Missing user identity")

            # A verified Clerk session alone does not confer membership.
            approved = {entry.strip() for entry in
                        os.getenv("SS_APPROVED_CLERK_IDS", "").split(",")
                        if entry.strip()}
            if user_id not in approved:
                return jsonify(success=False, code="approval_required",
                               error="Owner approval required."), 403

            g.user_id = user_id

        except Exception as exc:

            current_app.logger.error(
                "Authentication exception: route=%s type=%s",
                request.path,
                type(exc).__name__
            )

            return jsonify({
                "success": False,
                "error": "Invalid or expired session"
            }), 401

        return func(*args, **kwargs)

    return wrapper