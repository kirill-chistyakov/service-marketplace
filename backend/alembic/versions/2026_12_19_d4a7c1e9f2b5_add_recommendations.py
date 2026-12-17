"""add recommendations

Revision ID: d4a7c1e9f2b5
Revises: b8f3d2a6e9c1
Create Date: 2026-12-19 12:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d4a7c1e9f2b5"
down_revision: str | Sequence[str] | None = "b8f3d2a6e9c1"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "recommendations",
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("listing_id", "user_id"),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("recommendations")
