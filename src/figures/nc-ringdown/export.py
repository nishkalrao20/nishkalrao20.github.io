"""Build P04 from the nc_ringdown RIT archive with pyRing TEOBPM and SciPy."""
import csv
import json
import pickle
import sys
from pathlib import Path
from types import SimpleNamespace

import numpy as np
from scipy.linalg import cholesky, solve_triangular, toeplitz
from scipy.optimize import least_squares
from pyRing.waveform import TEOBPM

# Only stored attributes are needed; avoid loading the historical waveform engine.
class SavedRun(pickle.Unpickler):
    def find_class(self, module, name):
        if module.startswith("bayRing."):
            return SimpleNamespace
        if module.startswith("numpy") and name in {"_reconstruct", "ndarray", "dtype", "scalar"}:
            return super().find_class(module, name)
        raise ValueError(f"Unexpected class in RIT run: {module}.{name}")


def fit_local(nr, family, time, target):
    """Fit the complex quadrupole, eliminating the constant phase analytically."""
    eccentric = family == "RatExp"
    m1 = nr.q / (1 + nr.q)
    m2 = 1 - m1
    nu = m1 * m2
    mode = (2, 2)
    names = ["c3A", "c3p", "c4p"]
    lower, upper = [-4.5, 1e-6, 0], [.9, 10, 10]
    seeds = [[-.5, 3, 1]]
    merger = {}
    if eccentric:
        names.extend(["c2A", "c2p"])
        lower.extend([-5, 1e-6])
        upper.extend([5, 10])
        seeds = [[-.5, 3, 1, .18, .18], [-1, 3, 1, -.18, .18]]
        merger = dict(omg_peak=nr.omg_peak_22, A_peak_over_nu=nr.A_peak_22 / nu,
                      A_peakdotdot_over_nu=nr.A_peak22dotdot / nu)

    def strain(params):
        coeff = {**merger, **dict(zip(names, params))}
        model = TEOBPM(0., m1, m2, 0., 0., {mode: 0.}, 1., 0., 0., [mode], {},
                       geom=1, template=family, merger_data=int(eccentric), global_fit=0,
                       NR_fit_coeffs={"Mf": nr.Mf, "af": nr.af, mode: coeff})
        plus, cross = model.waveform(time)[3:5]
        h = plus - 1j * cross
        phase = np.angle(np.vdot(h, target))
        return h * np.exp(1j * phase)

    def residual(params):
        delta = strain(params) - target
        if not np.all(np.isfinite(delta)):
            return np.full(2 * len(time), 1e3)
        return np.r_[delta.real, delta.imag]

    candidates = []
    for seed in seeds:
        result = least_squares(residual, seed, bounds=(lower, upper), max_nfev=500)
        if result.success and np.isfinite(strain(result.x)).all():
            candidates.append(result)
    if not candidates:
        raise ValueError(f"No finite converged {family} fit for {nr.NR_ID}")
    best = min(candidates, key=lambda r: r.cost)
    return strain(best.x).real


def add_mismatches(examples, asd_path):
    """Finite-window mismatch of the displayed real strains at their fitted alignment."""
    frequency, asd = np.loadtxt(asd_path, unpack=True)
    # Catalog grid: one third of the total mass in geometric units per sample.
    step = 1 / 3
    dt = step * 60 * 4.9254909476412675e-6  # 60 solar masses in seconds, times step
    nyquist = 0.5 / dt
    # Piecewise-linear PSD with constant endpoint extensions. Its cosine
    # integral gives the covariance between samples at each time lag.
    knots = np.r_[0., frequency[frequency < nyquist], nyquist]
    psd = np.interp(knots, frequency, (asd / asd.min()) ** 2)
    length = max(len(row["RatExp"]) for row in examples.values())
    acf = np.empty(length)
    acf[0] = np.sum(np.diff(knots) * (psd[1:] + psd[:-1]) / 2)
    k = 2 * np.pi * dt * np.arange(1, length)[:, None]
    # After integration by parts the sine endpoint terms vanish at Nyquist.
    # cos(k*b) - cos(k*a) in product form avoids cancellation at small lags.
    cosine_diff = -2 * np.sin(k * (knots[1:] + knots[:-1]) / 2) * np.sin(k * np.diff(knots) / 2)
    acf[1:] = (cosine_diff @ (np.diff(psd) / np.diff(knots))) / k[:, 0] ** 2
    chol = cholesky(toeplitz(acf[:length]), lower=True)
    for row in examples.values():
        start = row["start"]
        times = row["time"][start:]
        assert np.allclose(np.diff(times), step, atol=1e-5, rtol=0)
        names = ("RatExp", "HypTan")
        samples = np.column_stack([row["nr"][start:], *(row[name] for name in names)])
        n = len(samples)
        white = solve_triangular(chol[:n, :n], samples, lower=True)
        unit = white / np.linalg.norm(white, axis=0)
        # Half the squared separation equals one minus the normalized overlap.
        mismatch = 0.5 * np.sum((unit[:, 1:] - unit[:, :1]) ** 2, axis=0)
        row["mismatch"] = dict(zip(names, mismatch.tolist()))


def export(checkout):
    examples = {}
    with (checkout / "src/data/RIT_Parameters_non-spinning.csv").open() as table:
        rows = list(csv.DictReader(table))
    for row in rows:
        identifier = row["ID"]
        path = checkout / f"src/output/qc_fits_rit_non-spinning/RIT_{identifier}_1/NR_sim.pkl"
        with path.open("rb") as source:
            nr = SavedRun(source).load()[0]
        assert str(nr.NR_ID) == identifier and (nr.l, nr.m, nr.chi1, nr.chi2) == (2, 2, 0, 0)
        t = np.asarray(nr.t_NR) - nr.t_peak
        assert np.all(np.diff(t) > 0) and np.isclose(nr.ecc, float(row["ecc"]))
        shown = (t >= -15.0001) & (t <= 60.0001)
        time = t[shown]
        start = int(np.searchsorted(time, 0.))
        segment = time[start:]
        target = np.asarray(nr.NR_cpx)[shown][start:]
        assert np.allclose(segment, (nr.t_NR_cut - nr.t_peak)[:len(segment)])
        assert np.allclose(target, nr.NR_cpx_cut[:len(segment)]) and np.isfinite(target).all()
        curves = {family: fit_local(nr, family, segment, target).round(7).tolist()
                  for family in ("RatExp", "HypTan")}
        examples[identifier] = dict(q=round(max(nr.q, 1 / nr.q), 6), e0=nr.ecc,
                                    time=time.round(6).tolist(), start=start,
                                    nr=nr.NR_r[shown].round(7).tolist(), **curves)
    add_mismatches(examples, checkout.parent / "bayRing/PSDs/asd_aLIGODesignSensitivityT1800044.txt")
    out = Path(__file__).with_name("waveforms.json")
    out.write_text(json.dumps(examples, separators=(",", ":"), allow_nan=False) + "\n")
    print(f"Exported {len(examples)} local comparisons")


if __name__ == "__main__":
    export(Path(sys.argv[1]))
