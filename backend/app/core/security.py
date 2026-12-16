import asyncio

from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

# Argon2id with the RFC 9106 low-memory settings: 64 MiB, 3 passes.
_hasher = PasswordHasher()

# Checked when the phone is unknown, so a wrong phone takes as long as a wrong password.
_DUMMY_HASH = _hasher.hash("not a real password")


async def hash_password(password: str) -> str:
    # About 50 ms of CPU, so it runs outside the event loop.
    return await asyncio.to_thread(_hasher.hash, password)


def _verify(password_hash: str, password: str) -> bool:
    try:
        return _hasher.verify(password_hash, password)
    except VerificationError:
        return False


async def verify_password(password_hash: str | None, password: str) -> bool:
    ok = await asyncio.to_thread(_verify, password_hash or _DUMMY_HASH, password)
    return ok and password_hash is not None
