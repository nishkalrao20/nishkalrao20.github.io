"""python export.py <qqnm root> <SXS catalog simulations_v3.0.0.bz2>"""
import json
import sys
from pathlib import Path
from zipfile import ZipFile

import lal
import numpy as np
import qnm
from scipy.interpolate import CubicSpline

folder = Path(sys.argv[1]) / "data/sxs/sxs3617"
inj = json.loads((folder / "injection.json").read_text())
with ZipFile(sys.argv[2]) as catalog:
    metadata = json.loads(catalog.read("simulations.json"))[inj["sim"]]
spin = np.linalg.norm(metadata["remnant_dimensionless_spin"])
seconds, plus, _ = np.loadtxt(folder / "hp_hc.txt").T
times = seconds / (inj["Mf_det"] * lal.MTSUN_SI)
assert np.all(np.diff(times) > 0) and times[0] < -20 and times[-1] > 60
# t=0 already marks max ||h_lm|| in the upstream polarization export.
late = (times >= 150) & (times <= 175)
baseline = float(np.median(plus[late])*1e21)
step, duration = 0.125, 40
first, last = -20, 60
grid = np.arange(first, last + step/2, step)
hp = CubicSpline(times, plus * 1e21)(grid)
omega = [qnm.modes_cache(s=-2, l=l, m=l, n=n)(a=spin)[0]
         for l, n in [(2, 0), (2, 1), (4, 0)]]
omega.insert(2, 2*omega[0])
dt = np.arange(0, duration+step/2, step)
columns = np.column_stack([part for w in omega for part in
                           (np.exp(-1j*w*dt).real, -np.exp(-1j*w*dt).imag)])
weights = np.ones(len(dt))
weights[[0, -1]] = 0.5
starts = list(range(19))
fits = {}
for start in starts:
    offset = round((start-first)/step)
    target = hp[offset:offset+len(dt)] - baseline
    stages = []
    for n in range(1, 5):
        design = columns[:, :2*n]
        coeff, _, rank, _ = np.linalg.lstsq(np.sqrt(weights)[:, None]*design,
                                              np.sqrt(weights)*target, rcond=None)
        assert rank == 2*n
        residual = target - design @ coeff
        error = np.sqrt((weights @ residual**2)/(weights @ target**2))
        assert not stages or error <= stages[-1]["error"] + 1e-13
        stages.append({"coeff": coeff.tolist(), "error": error})
    fits[start] = stages
data = {"first": first, "baseline": baseline, "step": step, "duration": duration, "starts": starts, "strain": hp.tolist(),
        "omega": [[z.real, z.imag] for z in omega], "fits": fits}
Path(__file__).with_name("sxs.json").write_text(json.dumps(data, allow_nan=False, separators=(",", ":"))+"\n")
