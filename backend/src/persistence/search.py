from sqlalchemy import ColumnElement, func

_LIKE_ESCAPE = "\\"


def _escape_like(term: str) -> str:
    # % and _ are LIKE wildcards: escaped, a user typing them searches for the character itself
    return (term.replace(_LIKE_ESCAPE, _LIKE_ESCAPE * 2)
                .replace("%", _LIKE_ESCAPE + "%")
                .replace("_", _LIKE_ESCAPE + "_"))


def contains_text(column, term: str) -> ColumnElement[bool]:
    """Case and diacritic insensitive "column contains term": 'saran' matches 'Šaran'.

    Needs the unaccent extension (migration 7c41e2a9b6d3). unaccent maps đ to d,
    so 'duro' finds 'Đuro' but 'djuro' does not.
    """
    pattern = f"%{_escape_like(term)}%"
    return func.unaccent(column).ilike(func.unaccent(pattern), escape=_LIKE_ESCAPE)
