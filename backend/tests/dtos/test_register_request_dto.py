"""RegisterRequestDTO: the rules for the body of POST /api/auth/register, without the database."""
import pytest
from pydantic import ValidationError

from dtos import RegisterRequestDTO
from models import Gender

TEXT_FIELDS = ["name", "surname", "state", "street", "street_number"]


def error_fields(error: ValidationError) -> set[str]:
    return {item["loc"][0] for item in error.errors()}


def test_valid_data(user_data):
    dto = RegisterRequestDTO.model_validate(user_data)
    assert dto.email == "pera@example.com"
    assert dto.gender == Gender.MALE


def test_all_invalid_fields_are_reported_at_once(user_data):
    user_data.update(email="pera", password="123", date_of_birth="2999-01-01", gender="x", name=" ")
    del user_data["street"]
    with pytest.raises(ValidationError) as error:
        RegisterRequestDTO.model_validate(user_data)
    assert error_fields(error.value) == {"email", "password", "date_of_birth", "gender", "name", "street"}


def test_role_is_ignored(user_data):
    dto = RegisterRequestDTO.model_validate({**user_data, "role": "admin"})
    assert "role" not in dto.model_dump()


def test_text_is_trimmed_and_email_lowercased(user_data):
    user_data.update(name="  Pera  ", email="  PERA@Example.com ")
    dto = RegisterRequestDTO.model_validate(user_data)
    assert (dto.name, dto.email) == ("Pera", "pera@example.com")


def test_password_is_not_trimmed(user_data):
    user_data["password"] = "  lozinka  "
    assert RegisterRequestDTO.model_validate(user_data).password == "  lozinka  "


@pytest.mark.parametrize("field,limit", [("name", 100), ("surname", 100), ("state", 100),
                                         ("street", 255), ("street_number", 30)])
def test_text_length_limit_matches_the_model(user_data, field, limit):
    user_data[field] = "x" * limit
    RegisterRequestDTO.model_validate(user_data)
    user_data[field] = "x" * (limit + 1)
    with pytest.raises(ValidationError) as error:
        RegisterRequestDTO.model_validate(user_data)
    assert error_fields(error.value) == {field}


@pytest.mark.parametrize("password", ["1234567", "x" * 129])
def test_password_must_have_8_to_128_characters(user_data, password):
    user_data["password"] = password
    with pytest.raises(ValidationError):
        RegisterRequestDTO.model_validate(user_data)


@pytest.mark.parametrize("birth", ["2999-01-01", "1899-12-31", "10.05.2000", 946684800, None])
def test_invalid_date_of_birth(user_data, birth):
    user_data["date_of_birth"] = birth
    with pytest.raises(ValidationError):
        RegisterRequestDTO.model_validate(user_data)


@pytest.mark.parametrize("field", [*TEXT_FIELDS, "email", "password"])
def test_nul_character_is_rejected(user_data, field):
    user_data[field] += "\x00"
    with pytest.raises(ValidationError) as error:
        RegisterRequestDTO.model_validate(user_data)
    assert field in error_fields(error.value)


@pytest.mark.parametrize("field", [*TEXT_FIELDS, "email", "password"])
def test_lone_surrogate_is_rejected(user_data, field):
    user_data[field] += "\ud800"
    with pytest.raises(ValidationError) as error:
        RegisterRequestDTO.model_validate(user_data)
    assert field in error_fields(error.value)