"""Export the GW250114 panels using the same cases and seed mixture as notebooks/qqnm.ipynb.

Run with the qqnm repository root as the only argument. Store summaries, not samples.
"""
import json
import sys
from pathlib import Path

import contourpy
import numpy as np

root = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(root / "scripts"))
import nlqnm as nl
from nlqnm.plots import kde2d, hpd_level

models = ["kerr0", "kerr", "kerrqqnm"]
reference = "kerr"
data = nl.load_cases(models, nl.Paths(root=str(root)), dirs=("qnm", "qqnm"))
term = data["kerrqqnm"].model.term("quad")
assert term.variant == "free" and term.parents == ("2220", "2220") and term.amp_bounds == (0, .06)
assert [r.model.family for r in data.values()] == ["220", "220+221", "220+221+Q"]
times = sorted(set.intersection(*(set(r.times) for r in data.values())))
bf = nl.bayes_factors(data, models, reference).set_index(["model", "time"])
def interval(samples):
    return np.quantile(samples, [.05, .5, .95]).round(6).tolist()

rows = []
for name in models:
    case = data[name]
    series = []
    for t in times:
        samples = case.samples.loc[case.samples.time == t]
        ev = case.evidence.loc[t]
        assert samples.seed.nunique() == ev.nseeds and np.isfinite(ev.lnZ_err)
        X, Y, density = kde2d(samples.final_mass, samples.final_spin)
        level = hpd_level(density, .9)
        lines = contourpy.contour_generator(X, Y, density).lines(level)
        assert lines
        row = dict(mass=interval(samples.final_mass), spin=interval(samples.final_spin),
                   contour=[line.round(5).tolist() for line in lines],
                   seeds=int(ev.nseeds), logB=0., error=0.)
        if name != reference:
            row.update(logB=float(bf.loc[(name,t),"lnB"]), error=float(bf.loc[(name,t),"lnB_err"]))
        if name == "kerrqqnm":
            ratio = samples.ratio_quad
            counts, _ = np.histogram(ratio, bins=30, range=term.amp_bounds)
            assert counts.sum() == len(ratio)
            row.update(ratio=interval(ratio), histogram=counts.tolist())
        series.append(row)
    rows.append(series)
payload = dict(times=times, rows=rows)
Path(__file__).with_name("event.json").write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False)+"\n")
print("Start times:", times)
for name, series in zip(models, rows):
    print(name, "at 6:", {k:v for k,v in series[times.index(6)].items() if k not in ("contour","histogram")})
