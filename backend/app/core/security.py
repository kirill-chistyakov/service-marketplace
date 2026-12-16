import asyncio

from argon2 import PasswordHasher

# Argon2id with the RFC 9106 low-memory settings: 64 MiB, 3 passes.
_hasher = PasswordHasher()


async def hash_password(password: str) -> str:
    # About 50 ms of CPU, so it runs outside the event loop.
    return await asyncio.to_thread(_hasher.hash, password)
