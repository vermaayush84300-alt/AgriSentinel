from unittest.mock import patch

import pytest

from app.services.satellite.cfs_temperature import get_cfs_temperature


def test_cfs_rejects_reversed_dates():
    with pytest.raises(ValueError):
        get_cfs_temperature(26.4, -88.6, "2018-03-14", "2018-03-01")


def test_cfs_requires_earth_engine():
    with patch("app.services.satellite.earth_engine_service.EE_AVAILABLE", False):
        with pytest.raises(RuntimeError):
            get_cfs_temperature(26.4, -88.6, "2018-03-01", "2018-03-14")
