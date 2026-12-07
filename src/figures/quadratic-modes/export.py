"""Rebuild the small browser dataset: python export.py /path/to/qqnm."""
import json
import sys
from pathlib import Path

import lal
import numpy as np
from scipy.linalg import solve_triangular, toeplitz
import qnm

run = Path(sys.argv[1]) / "output/qnm/gw250114kerr_t00_s1234/Noise"
spin = 0.692
mass = 68.41
mass_ms = mass * lal.MTSUN_SI * 1000
gps_h1 = 1420878141.2190118
omega = {key: qnm.modes_cache(s=-2, l=l, m=l, n=n)(a=spin)[0]
         for key, l, n in [("220", 2, 0), ("221", 2, 1), ("440", 4, 0)]}
omega["quadratic"] = 2 * omega["220"]
omega["cubic"] = 2 * omega["220"] - omega["220"].conjugate()
data = {"mass": mass, "spin": spin, "massMs": mass_ms, "rate": 4096,
        "samples": 128, "starts": [0,1,2,3,4,5,6,9,12,15,18], "modes": [],
        "detectors": {}}
for key, w in omega.items():
    data["modes"].append({"id": key, "hz": float(w.real * 1000 / (2*np.pi*mass_ms)),
                          "tauMs": float(-mass_ms/w.imag)})
for detector in ("H1", "L1"):
    delay = lal.ArrivalTimeDiff(lal.cached_detector_by_prefix[detector].location,
                                lal.cached_detector_by_prefix["H1"].location,
                                2.3332345218980706, 0.19024356075903648, lal.LIGOTimeGPS(gps_h1))
    times, strain = np.loadtxt(run / f"signal_chunk_times_data_{detector}.txt").T
    offset = (times - gps_h1 - delay)*1000
    keep = (offset >= 0) & (offset < 40)
    assert np.all(np.diff(times[keep]) == 1/data["rate"])
    acf = np.loadtxt(next(run.glob(f"ACF_TD_cropped_{detector}_*.txt")))[:data["samples"]]
    # Factor the ill-conditioned short-window covariance in LAPACK once. Linearity
    # lets the browser shift these ten whitened quadratures to any sample origin.
    L = np.linalg.cholesky(toeplitz(acf*1e42))
    sample_ms = np.arange(data["samples"])*1000/data["rate"]
    basis = np.array([np.exp(-sample_ms/m["tauMs"])*fn(2*np.pi*m["hz"]*sample_ms/1000)
                      for m in data["modes"] for fn in (np.cos, np.sin)])
    white_data = []
    for start in data["starts"]:
        i = np.searchsorted(offset, start*mass_ms)
        white_data.append(solve_triangular(L, strain[i:i+data["samples"]]*1e21, lower=True))
    data["detectors"][detector] = {"firstMs": float(offset[keep][0]), "delayMs": delay*1000,
        "strain": (strain[keep]*1e21).tolist(), "whiteData": np.asarray(white_data).tolist(),
        "whiteBasis": solve_triangular(L, basis.T, lower=True).T.tolist()}
Path(__file__).with_name("event.json").write_text(json.dumps(data, allow_nan=False, separators=(",",":"))+"\n")
