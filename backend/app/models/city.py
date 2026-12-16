from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base


class City(Base):
    __tablename__ = "cities"

    slug: Mapped[str] = mapped_column(primary_key=True)
    name: Mapped[str]
