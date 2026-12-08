"""Pass the lightring release root (Cheung, Zenodo 22071387).

Uses its scripts, full-rate paper records, grid settings, and plunge worldline.
"""
import json
import sys
from pathlib import Path

import numpy as np

root = Path(sys.argv[1]).resolve()
sys.path[:0] = [str(root / "scripts"), str(root / "src")]
import fig_waveform_panel as panel

cfg = panel.naming.filter_cfg("np7nr7")
u, _, full, _ = panel.load("full", "", cfg)
ui, _, inside, _ = panel.load("in", "in_", cfg)
uo, _, outside, _ = panel.load("out", "out_", cfg)
assert np.array_equal(u, ui) and np.array_equal(u, uo)
crossing = panel.u_light_ring()
inside, _, _, _ = panel.despike(u, full, inside, outside, crossing)
time = panel.SCALE * (u - crossing)

# Uniform subsampling retains solver values and brackets both chart edges.
stride = max(1, round(0.05 / (time[1] - time[0])))
keep = slice(np.searchsorted(time, -60)-1, np.searchsorted(time, 10)+stride, stride)
t = time[keep]
assert t[0] <= -60 and t[-1] >= 10 and np.allclose(np.diff(t), t[1]-t[0])
visible = (time >= panel.XLIM[0]) & (time <= panel.XLIM[1])
peak = time[visible][np.argmax(abs(full[visible]))]
def components(wave):
    return dict(real=wave[keep].real.tolist(), imaginary=wave[keep].imag.tolist())

out = dict(first=float(t[0]), step=float(t[1]-t[0]), directStart=float(peak),
           directEnd=panel.DW_X_END["np7nr7"], full=components(full), inside=components(inside))
Path(__file__).with_name("filtered-waveform.json").write_text(
    json.dumps(out, separators=(",", ":"), allow_nan=False) + "\n"
)
