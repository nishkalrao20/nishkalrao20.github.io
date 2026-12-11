"""Tabulate each selectable IMRPhenomXPHM mass using the study's O4 noise curves."""
import json
import sys
from pathlib import Path

import bilby
import numpy as np

root = Path(sys.argv[1]).resolve()
out = Path(__file__).parent
injections = root / "src/output/pe_population/injections"
a, b = [np.load(injections / f"SINGLES_{letter}_1.0_1.0_0.02.npy",
                allow_pickle=True).item() for letter in "AB"]
fs, duration = 4000, 16
freq = np.fft.rfftfreq(fs * duration, 1 / fs)
band = (freq >= 20) & (freq <= 1024)
epoch = float(a["geocent_time"])
network = []
for name in ("H1", "L1", "V1"):
    ifo = bilby.gw.detector.get_empty_interferometer(name)
    curve = "aVirgo_O4high_NEW" if name == "V1" else "aLIGO_O4high"
    f, psd = np.loadtxt(root / f"psds/psd_{curve}.txt").T
    assert f[0] <= 20 and f[-1] >= 1024
    network.append((ifo, np.interp(freq[band], f, psd)))

# B can be advanced or delayed by 100 ms without leaving this saved interval.
first, last = -1280, 1040
indices = np.arange(first, last + 1)
keys = "mass_1 mass_2 luminosity_distance a_1 tilt_1 phi_12 a_2 tilt_2 phi_jl theta_jn phase".split()


def strain(source, mass_ratio):
    params = {k: float(source[k]) for k in keys}
    for k in ("mass_1", "mass_2"):
        params[k] = float(a[k]) * mass_ratio
    h = bilby.gw.source.lal_binary_black_hole(
        freq, **params, waveform_approximant="IMRPhenomXPHM",
        minimum_frequency=20., reference_frequency=50., maximum_frequency=1024.)
    ra, dec, psi = (float(source[k]) for k in ("ra", "dec", "psi"))
    norm_squared = 0.
    for ifo, psd in network:
        projected = sum(ifo.antenna_response(ra, dec, epoch, psi, pol) * v for pol, v in h.items())
        norm_squared += (4 / duration) * np.sum(abs(projected[band]) ** 2 / psd)
        if ifo.name == "H1":
            arrival = ifo.time_delay_from_geocenter(ra, dec, epoch)
            hanford = projected * np.exp(-2j * np.pi * freq * arrival)
    factor = 30 / np.sqrt(norm_squared)
    assert np.isclose(factor**2 * norm_squared, 900)
    return np.fft.irfft(hanford)[indices] * (fs * 1e21 * factor)


mass_steps = 300
waves = np.stack([strain(a, 1)] + [strain(b, (100 + i) / 200) for i in range(mass_steps + 1)])
assert np.isfinite(waves).all()
scale = abs(waves).max() / 32767
packed = np.rint(waves / scale).astype("<i2")
assert np.max(abs(waves - packed * scale)) <= .500001 * scale
# The initial view also renders when JavaScript or the full bank is unavailable.
(out / "initial-strains.json").write_text(json.dumps(packed[[0, 101]].tolist(), separators=(",", ":")) + "\n")
(out / "strains.bin").write_bytes(packed.tobytes())
(out / "strain-grid.json").write_text(json.dumps(dict(fs=fs, first=first, length=len(indices),
    scale=scale, massMin=.5, massStep=.005, massSteps=mass_steps)) + "\n")
print("Strains:", waves.shape, "maximum absolute rounding error in strain:", .5e-21 * scale)
