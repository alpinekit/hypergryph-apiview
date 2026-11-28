"""Compatibility entry point for the canonical native Chromium request suite."""
import runpy
from pathlib import Path
runpy.run_path(str(Path(__file__).with_name("browser_request.py")),run_name="__main__")
