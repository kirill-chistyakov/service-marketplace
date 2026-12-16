"""add cities

Revision ID: a3d9e5f1c2b6
Revises: 8e41f0c2b7a3
Create Date: 2026-12-18 10:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "a3d9e5f1c2b6"
down_revision: str | Sequence[str] | None = "8e41f0c2b7a3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    cities = op.create_table(
        "cities",
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.PrimaryKeyConstraint("slug"),
    )
    op.bulk_insert(
        cities,
        [
            {"slug": "amsterdam", "name": "Amsterdam"},
            {"slug": "eindhoven", "name": "Eindhoven"},
            {"slug": "rotterdam", "name": "Rotterdam"},
            {"slug": "the-hague", "name": "The Hague"},
            {"slug": "utrecht", "name": "Utrecht"},
        ],
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("cities")
