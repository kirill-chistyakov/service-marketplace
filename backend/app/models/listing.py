import uuid

from sqlalchemy import CheckConstraint, ForeignKey, Index, text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class Listing(Base):
    __tablename__ = "listings"
    __table_args__ = (
        CheckConstraint("status IN ('active', 'blocked')", name="listings_status_check"),
        Index(
            "listings_search_idx",
            "category",
            "city",
            text("recommendation_count DESC"),
            postgresql_where=text("status = 'active'"),
        ),
    )
    __mapper_args__ = {"eager_defaults": True}  # noqa: RUF012

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, server_default=text("gen_random_uuid()"))
    specialist_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), unique=True)
    category: Mapped[str] = mapped_column(ForeignKey("categories.slug"))
    city: Mapped[str] = mapped_column(ForeignKey("cities.slug"))
    status: Mapped[str] = mapped_column(server_default="active")
    recommendation_count: Mapped[int] = mapped_column(server_default="0")


class Service(Base):
    __tablename__ = "services"
    __table_args__ = (CheckConstraint("price_cents >= 0", name="services_price_cents_check"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, server_default=text("gen_random_uuid()"))
    listing_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("listings.id"))
    name: Mapped[str]
    price_cents: Mapped[int]
