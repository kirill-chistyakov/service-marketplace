import random


def new_phone() -> str:
    """A phone no other test uses: all tests share one database."""
    return f"+3161{random.randrange(10**7):07d}"


def sign_up_body(phone: str | None = None) -> dict[str, str]:
    return {"first_name": "Victoria", "last_name": "Smith", "phone": phone or new_phone(), "password": "secret-123"}
