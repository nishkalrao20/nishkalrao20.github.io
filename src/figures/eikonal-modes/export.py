"""Export the full-trajectory samples from Cheung's data release (Zenodo 22071387).

Pass the extracted lightring/data/reduced directory from data.tar.
The lower panel of scripts/fig_waveform_panel.py specifies the time convention,
complex spheroidal projection, filter set, and the direct-wave display interval.
"""
import json
import sys
from pathlib import Path

import numpy as np

root = Path(sys.argv[1])
tag = "c0.7_l1.0"
rows = json.loads((root / "grid_settings.json").read_text())["rows"]
settings = next(row for row in rows if row["tag"] == tag)
record = root / f"hd_dg_{tag}_kinfrz5e3rk4_kx2s6p3x4rtf_N8_tm237_reduced.npz"
with np.load(record) as data:
    assert str(data["seg"]) == "full" and float(data["chi"]) == 0.7
    assert int(data["filter_Np"]) == int(data["filter_Nr"]) == 7
    time = 2 * (data["u"] - settings["u_LR_scri"])  # stored in units of 2M
    signal = data["s220_filt"]
    step = 2 * float(data["du"])

assert np.allclose(np.diff(time), step, rtol=0, atol=1e-10)
visible = (time >= -80) & (time <= 60)
peak = time[visible][np.argmax(np.abs(signal[visible]))]
# Include both bracketing samples so the chart can interpolate at its edges.
section = slice(np.searchsorted(time, -80)-1, np.searchsorted(time, 10)+1)
wave = signal[section]
out = dict(first=float(time[section][0]), step=step, directStart=float(peak),
           directEnd=-15, real=wave.real.tolist(), imaginary=wave.imag.tolist())
Path(__file__).with_name("filtered-waveform.json").write_text(
    json.dumps(out, separators=(",", ":"), allow_nan=False) + "\n"
)
