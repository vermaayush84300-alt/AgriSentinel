import numpy as np
from app.services.vegetation.indices_service import VegetationIndexService

def test_ndvi_calculation():
    nir = np.array([0.5, 0.6, 0.4])
    red = np.array([0.1, 0.2, 0.4])
    ndvi = VegetationIndexService.calculate_ndvi(nir, red)
    
    # (0.5 - 0.1) / (0.5 + 0.1) = 0.4 / 0.6 = ~0.667
    assert np.isclose(ndvi[0], 0.6667, atol=1e-3)
    # (0.6 - 0.2) / (0.6 + 0.2) = 0.4 / 0.8 = 0.5
    assert np.isclose(ndvi[1], 0.5, atol=1e-3)
    # (0.4 - 0.4) / (0.4 + 0.4) = 0.0
    assert np.isclose(ndvi[2], 0.0, atol=1e-3)

def test_ndvi_division_by_zero():
    nir = np.array([0.0, 0.5])
    red = np.array([0.0, 0.1])
    ndvi = VegetationIndexService.calculate_ndvi(nir, red)
    assert np.isnan(ndvi[0])
    assert not np.isnan(ndvi[1])

def test_ndmi_calculation():
    nir = np.array([0.5, 0.4])
    swir = np.array([0.2, 0.3])
    ndmi = VegetationIndexService.calculate_ndmi(nir, swir)
    # (0.5 - 0.2) / (0.5 + 0.2) = 0.3 / 0.7 = ~0.4285
    assert np.isclose(ndmi[0], 0.4286, atol=1e-3)

def test_summary_statistics():
    arr = np.array([0.2, 0.4, 0.6, 0.8, np.nan])
    stats = VegetationIndexService.compute_summary_statistics(arr)
    assert stats["valid_count"] == 4
    assert stats["mean"] == 0.5
    assert stats["min"] == 0.2
    assert stats["max"] == 0.8
