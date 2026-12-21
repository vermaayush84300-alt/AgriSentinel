import pytest

from app.services.satellite import earth_engine_service
from app.services.satellite.forest_observations import get_forest_observations


def test_rejects_reversed_and_long_intervals():
    with pytest.raises(ValueError):
        get_forest_observations(18, 74, '2025-02-01', '2025-01-01', 5)
    with pytest.raises(ValueError):
        get_forest_observations(18, 74, '2020-01-01', '2025-01-01', 5)


def test_unavailable_service_does_not_invent_observations(monkeypatch):
    monkeypatch.setattr(earth_engine_service, 'EE_AVAILABLE', False)
    with pytest.raises(RuntimeError):
        get_forest_observations(18, 74, '2025-01-01', '2025-02-01', 5)
