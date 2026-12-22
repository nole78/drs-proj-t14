from datetime import datetime

from sqlalchemy import DateTime, event
from sqlalchemy.orm import Mapped, Session, mapped_column, with_loader_criteria


class SoftDeleteMixin:
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


@event.listens_for(Session, "do_orm_execute")
def _filter_soft_deleted(execute_state):
    if not execute_state.is_select or execute_state.is_relationship_load:
        return

    if execute_state.execution_options.get("include_deleted", False):
        # Keep an all-inclusive criterion on the root query so relationship loaders inherit
        # the include_deleted policy instead of applying their own default filter.
        criteria = lambda model: model.deleted_at.is_(None) | model.deleted_at.is_not(None)
    else:
        criteria = lambda model: model.deleted_at.is_(None)

    execute_state.statement = execute_state.statement.options(
        with_loader_criteria(
            SoftDeleteMixin,
            criteria,
            include_aliases=True,
        )
    )
