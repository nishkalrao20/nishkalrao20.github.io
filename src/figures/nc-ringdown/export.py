"""Export the RIT examples in notebooks/rit_waveform.ipynb from a local nc_ringdown checkout."""
import json
import pickle
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np

# Only stored attributes are needed; avoid loading the historical waveform engine.
class SavedRun(pickle.Unpickler):
    def find_class(self, module, name):
        if module.startswith("bayRing."):
            return SimpleNamespace
        if module.startswith("numpy") and name in {"_reconstruct", "ndarray", "dtype", "scalar"}:
            return super().find_class(module, name)
        raise ValueError(f"Unexpected class in RIT run: {module}.{name}")


runs = Path(sys.argv[1]) / "src/output/nc_qc_fits/outputs"
examples = {}
for identifier, suffix in [("1479", "_2"), ("1334", "")]:
    result = {"fits": {}}
    for fit, fit_suffix in [("global", "_0"), ("local", "")]:
        result["fits"][fit] = {}
        for family, tag in [("RatExp", "NC"), ("HypTan", "QC")]:
            path = runs / f"RIT_{tag}{suffix}{fit_suffix}" / "NR_sim.pkl"
            with path.open("rb") as source:
                snapshot = SavedRun(source).load()
                nr, reconstruction = snapshot[0], snapshot[2]
            assert str(nr.NR_ID) == identifier and (nr.l, nr.m) == (2, 2)
            time = np.asarray(nr.t_NR) - nr.t_peak
            cut_time = np.asarray(nr.t_NR_cut) - nr.t_peak
            assert np.all(np.diff(time) > 0) and abs(cut_time[0]) < 1e-8
            display = (time >= -15.0001) & (time <= 60.0001)
            after = (cut_time <= 60.0001)
            if "time" not in result:
                result.update(time=time[display].round(7).tolist(),
                              nr=np.asarray(nr.NR_r)[display].round(9).tolist(),
                              start=int(np.count_nonzero(time[display] < 0)),
                              q=round(max(nr.q, 1/nr.q), 3), e0=nr.ecc)
            start = result["start"]
            assert np.allclose(result["time"][start:], cut_time[after], atol=1e-7, rtol=0)
            assert np.allclose(result["nr"][start:], np.asarray(nr.NR_r_cut)[after], atol=1e-9, rtol=0)
            strain = np.asarray(reconstruction.wf_r)
            assert strain.shape == cut_time.shape and np.isfinite(strain).all()
            result["fits"][fit][family] = strain[after].round(9).tolist()
    examples[identifier] = result
Path(__file__).with_name("waveforms.json").write_text(json.dumps(examples, separators=(",", ":"), allow_nan=False)+"\n")
