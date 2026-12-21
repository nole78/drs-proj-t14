from sqlalchemy import ColumnElement

# ICU collation with Serbian Latin rules (ships with the Postgres image):
# C < Č < Ć, D < Dž < Đ, L < Lj, N < Nj, S < Š, Z < Ž.
# The database's default collation sorts by byte value, which puts Š after T.
SERBIAN_COLLATION = "sr-Latn-x-icu"


def serbian_order(column) -> ColumnElement:
    # Usage: db.select(Fish).order_by(serbian_order(Fish.name))
    return column.collate(SERBIAN_COLLATION)
