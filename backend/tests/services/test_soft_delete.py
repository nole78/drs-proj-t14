from datetime import datetime, timezone

import pytest
from sqlalchemy import ForeignKey, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, selectinload

from models import SoftDeleteMixin


class Base(DeclarativeBase):
    pass


class Parent(SoftDeleteMixin, Base):
    __tablename__ = "soft_delete_test_parents"

    id: Mapped[int] = mapped_column(primary_key=True)
    children: Mapped[list["Child"]] = relationship(back_populates="parent")


class Child(SoftDeleteMixin, Base):
    __tablename__ = "soft_delete_test_children"

    id: Mapped[int] = mapped_column(primary_key=True)
    parent_id: Mapped[int] = mapped_column(ForeignKey("soft_delete_test_parents.id"))
    parent: Mapped[Parent] = relationship(back_populates="children")


@pytest.fixture
def session():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as test_session:
        yield test_session
    engine.dispose()


@pytest.mark.parametrize("eager_load", [False, True])
def test_deleted_related_objects_are_hidden_by_default(session, eager_load):
    parent = Parent(children=[
        Child(),
        Child(deleted_at=datetime.now(timezone.utc)),
    ])
    session.add(parent)
    session.commit()
    parent_id = parent.id
    session.expunge_all()

    statement = select(Parent).where(Parent.id == parent_id)
    if eager_load:
        statement = statement.options(selectinload(Parent.children))
    loaded_parent = session.scalar(statement)

    assert loaded_parent is not None
    assert len(loaded_parent.children) == 1


@pytest.mark.parametrize("eager_load", [False, True])
def test_include_deleted_applies_to_related_objects(session, eager_load):
    parent = Parent(
        deleted_at=datetime.now(timezone.utc),
        children=[
            Child(),
            Child(deleted_at=datetime.now(timezone.utc)),
        ],
    )
    session.add(parent)
    session.commit()
    parent_id = parent.id
    session.expunge_all()

    statement = (
        select(Parent)
        .where(Parent.id == parent_id)
        .execution_options(include_deleted=True)
    )
    if eager_load:
        statement = statement.options(selectinload(Parent.children))
    loaded_parent = session.scalar(statement)

    assert loaded_parent is not None
    assert len(loaded_parent.children) == 2
