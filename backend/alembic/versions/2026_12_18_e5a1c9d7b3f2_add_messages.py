"""add messages

Revision ID: e5a1c9d7b3f2
Revises: c7b2f8e4a1d3
Create Date: 2026-12-18 18:00:00.000000

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e5a1c9d7b3f2"
down_revision: str | Sequence[str] | None = "c7b2f8e4a1d3"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "messages",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=True), nullable=False),
        sa.Column("client_id", sa.Uuid(), nullable=False),
        sa.Column("sender_id", sa.Uuid(), nullable=False),
        sa.Column("recipient_id", sa.Uuid(), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("sender_id <> recipient_id", name="messages_check"),
        sa.ForeignKeyConstraint(["recipient_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["sender_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("sender_id", "client_id"),
    )
    op.create_index("messages_pair_idx", "messages", ["sender_id", "recipient_id", sa.text("sent_at DESC")])
    op.create_index("messages_recipient_idx", "messages", ["recipient_id", sa.text("sent_at DESC")])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("messages")
