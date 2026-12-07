"""Regenerate sxs3994.json with the pm_spirals environment and its sibling checkout.

Reproduces sxs.ipynb at pm_spirals commit 03dda5f using SXS v3.0, Lev3, N2.
The five columns are elapsed time, |Z|, |Re Z|, frequency / omega, acceleration.
"""
import json
import sys
import zipfile
from pathlib import Path

import numpy as np
import pykerr
from sxs.waveforms.format_handlers import rotating_paired_diff_multishuffle_bzip2 as waveform_format

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parents[3] / "pm_spirals/src/scripts"))
from spiral_inference import Data

# Use the same cached catalog and waveform files as the notebook, offline.
cache = Path.home() / ".cache/sxs"
with zipfile.ZipFile(cache / "simulations_v3.0.0.bz2") as catalog:
    metadata = json.loads(catalog.read("simulations.json"))["SXS:BBH:3994"]
spin = max(np.linalg.norm(metadata["remnant_dimensionless_spin"]), 1e-4)
frequency = complex(pykerr.qnm.qnmomega(spin, 2, 0, 0)) / metadata["remnant_mass"]
omega, tau = frequency.real, -1 / frequency.imag
group = cache / "SXS:BBH:3994v3.0/Lev3:ExtraWaveforms.h5/Psi4_N2.dir"
wave = waveform_format.load(str(group), transform_to_inertial=True, drop_times_before=0)
time = np.asarray(wave.t, float)
mode = np.asarray(wave[:, wave.index(2, 0)])
data = Data(time - time[np.argmax(abs(mode))], mode, omega, tau,
            t_start=15, t_end=200, real=True, smooth=2, pad=10)
rows = np.column_stack((data.t - data.t[0], abs(data.h), abs(data.h.real),
                        data.F[1].imag / omega, data.F[2].imag))
series = dict(omega=omega, tau=tau, reference=data.t[0],
              samples=[[float(f"{value:.9g}") for value in row] for row in rows])
(here / "sxs3994.json").write_text(json.dumps(series, separators=(",", ":")) + "\n")
