from uuid import UUID

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from supabase_auth.errors import AuthError, AuthRetryableError

from .storage import supabase

bearer = HTTPBearer()

# Checks the token and returns the signed-in person's id
def get_user_id(credentials: HTTPAuthorizationCredentials = Depends(bearer)) -> UUID:
    try:
        response = supabase.auth.get_user(credentials.credentials)
    except AuthRetryableError:  # Supabase couldn't be reached, so the token may still be fine
        raise HTTPException(status_code=503, detail="Sign-in can't be checked right now. Try again.")
    except AuthError:
        raise HTTPException(status_code=401, detail="Please sign in again.")
    return UUID(response.user.id)
