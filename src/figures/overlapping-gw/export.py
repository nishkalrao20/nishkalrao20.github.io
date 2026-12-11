"""Export display data from the gw_overlap study. Run with its repository path."""
import itertools
import json
import sys
from pathlib import Path

import bilby
import h5py
import numpy as np

root = Path(sys.argv[1]) / "src/output/pe_population"
out = Path(__file__).parent
masses = [.5, 1., 2.]
snrs = [.5, 1.]
delays = [-100, -50, -30, -20, -10, 10, 20, 30, 50, 100]  # ms, B minus A
models = ["PE", "PE_ML2", "PE_ML2C", "PE_ML"]
fs, duration = 2048, 16
frequency = np.fft.rfftfreq(fs * duration, 1 / fs)
indices = np.arange(-440, 330)
detector = bilby.gw.detector.get_empty_interferometer("H1")
source_keys = "mass_1 mass_2 luminosity_distance a_1 tilt_1 phi_12 a_2 tilt_2 phi_jl theta_jn phase".split()


def component(p, offset):
    waveform = bilby.gw.source.lal_binary_black_hole(
        frequency, **{k: float(p[k]) for k in source_keys},
        waveform_approximant=p["approximant"], minimum_frequency=p["f_lower"],
        reference_frequency=p["f_ref"], maximum_frequency=fs / 2)
    ra, dec, tc, psi = (float(p[k]) for k in ["ra", "dec", "geocent_time", "psi"])
    projected = sum(detector.antenna_response(ra, dec, tc, psi, pol) * h
                    for pol, h in waveform.items())
    arrival = offset + detector.time_delay_from_geocenter(ra, dec, tc)
    shifted = projected * np.exp(-2j * np.pi * frequency * arrival)
    return (fs * 1e21 * np.fft.irfft(shifted)[indices]).round(6).tolist()


def histogram(values, bounds):
    counts, _ = np.histogram(values, bins=64, range=bounds)
    assert counts.sum() == len(values) and len(values)
    return counts.tolist()


cases = []
for mass, snr, delay in itertools.product(masses, snrs, delays):
    tag = f"{mass}_{snr}_{delay / 1000}"
    params = [np.load(root / "injections" / f"SINGLES_{letter}_{tag}.npy",
                      allow_pickle=True).item() for letter in "AB"]
    truth = [(p["mass_1"] * p["mass_2"]) ** .6 / (p["mass_1"] + p["mass_2"]) ** .2 for p in params]
    dt = float(params[1]["geocent_time"] - params[0]["geocent_time"])
    assert abs(dt - delay / 1000) < 2e-7 and np.isclose(truth[1] / truth[0], mass)

    mass_samples, evidence, noise = [], [], []
    extra = {}
    for model in models:
        folder = root / "final_result" / f"{model}_{tag}"
        filename, = folder.glob("*_result.hdf5")
        with h5py.File(filename) as f:
            post = f["posterior"]
            mass_samples.append(post["chirp_mass"][:])
            evidence.append(float(f["log_evidence"][()]))
            noise.append(float(f["log_noise_evidence"][()]))
            assert np.isclose(evidence[-1]-noise[-1], f["log_bayes_factor"][()], atol=1e-6, rtol=0)
            if model == "PE_ML2":
                assert np.all(post["imagetype"][:] == 2)
            if model == "PE_ML2C":
                extra["morse"] = histogram((post["imagetype"][:]-1)/2, (0, 1))
            if model == "PE_ML":
                extra["lensMass"] = histogram(post["Log_Mlz"][:], (-1, 5))
                extra["impact"] = histogram(post["yl"][:], (0, 5))
    assert np.ptp(noise) < 1e-6
    bounds = [float(np.floor(min(min(truth), *(v.min() for v in mass_samples)))),
              float(np.ceil(max(max(truth), *(v.max() for v in mass_samples))))]
    cases.append(dict(wave=[component(params[0], 0), component(params[1], dt)],
                      truth=np.round(truth, 5).tolist(), bounds=bounds,
                      mass=[histogram(v, bounds) for v in mass_samples],
                      logB=np.round((np.array(evidence)-evidence[0])/np.log(10), 6).tolist(), **extra))
payload = dict(masses=masses, snrs=snrs, delays=delays, fs=fs, first=int(indices[0]), cases=cases)
(out / "injections.json").write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False)+"\n")
print(f"Exported {len(cases)} injection pairs and {len(cases)*len(models)} Bilby results")
