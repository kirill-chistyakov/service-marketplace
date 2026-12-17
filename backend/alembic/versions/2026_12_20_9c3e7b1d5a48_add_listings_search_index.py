"""add listings search index

Revision ID: 9c3e7b1d5a48
Revises: f1c8b3e6a2d7
Create Date: 2026-12-20 10:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "9c3e7b1d5a48"
down_revision: str | Sequence[str] | None = "f1c8b3e6a2d7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_index(
        "listings_search_idx",
        "listings",
        ["category", "city", sa.text("recommendation_count DESC")],
        postgresql_where=sa.text("status = 'active'"),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("listings_search_idx", table_name="listings")
