from unittest.mock import patch

import pytest

from app.services.satellite.dynamic_world import get_dynamic_world


def test_dynamic_world_rejects_reversed_dates():
    with pytest.raises(ValueError, match="Start date"):
        get_dynamic_world(18.4, 76.5, "2024-12-31", "2024-01-01", 5, 0.6)


def test_dynamic_world_reports_unavailable_without_earth_engine():
    with patch("app.services.satellite.earth_engine_service.EE_AVAILABLE", False):
        with pytest.raises(RuntimeError, match="not initialized"):
            get_dynamic_world(18.4, 76.5, "2024-01-01", "2024-12-31", 5, 0.6)
