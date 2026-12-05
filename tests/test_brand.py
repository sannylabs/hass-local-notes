"""HA 2026.x shows custom integration icons from brand/; HACS checks for them too."""

from pathlib import Path

import pytest
from PIL import Image

BRAND = Path(__file__).parents[1] / "custom_components/local_notes/brand"


@pytest.mark.parametrize(("name", "size"), [("icon.png", 256), ("icon@2x.png", 512)])
def test_brand_icon(name, size):
    with Image.open(BRAND / name) as image:
        assert image.format == "PNG"
        assert image.size == (size, size)
