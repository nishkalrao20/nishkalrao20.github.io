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

models = ["kerr0", "kerr", "kerrqqnm", "kerrl"]
reference = "kerr"
data = nl.load_cases(models, nl.Paths(root=str(root)), dirs=("qnm", "qqnm"))
term = data["kerrqqnm"].model.term("quad")
assert term.variant == "free" and term.parents == ("2220", "2220") and term.amp_bounds == (0, .06)
assert [r.model.family for r in data.values()] == ["220", "220+221", "220+221+Q", "220+221+440"]
times = sorted(set.intersection(*(set(r.times) for r in data.values())))
bf = nl.bayes_factors(data, models, reference).set_index(["model", "time"])
# Use identical bin edges across all models and times for each parameter.
amplitudes = ["amp220", "amp221", "amp440"]
parameters = [*amplitudes, "ratio_quad"]
upper = {"ratio_quad": term.amp_bounds[1]}
for key in amplitudes:
    maximum = max(case.samples[key].max() for case in data.values() if key in case.samples)
    unit = 10. ** np.floor(np.log10(maximum))
    upper[key] = float(np.ceil(maximum / unit) * unit)


def histogram(samples, key):
    counts, _ = np.histogram(samples[key], bins=48, range=(0., upper[key]))
    assert counts.sum() == len(samples)
    return counts.tolist()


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
        row = dict(contour=[line.round(5).tolist() for line in lines],
                   histograms={key: histogram(samples, key) for key in parameters if key in samples},
                   logB=0., error=0.)
        if name != reference:
            row.update(logB=float(bf.loc[(name,t),"lnB"]), error=float(bf.loc[(name,t),"lnB_err"]))
        series.append(row)
    rows.append(series)
payload = dict(times=times, upper=upper, rows=rows)
Path(__file__).with_name("event.json").write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False)+"\n")
print("Start times:", times)
print("Histogram upper limits:", upper)
