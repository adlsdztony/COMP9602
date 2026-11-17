"""Generate the small Assignment 3 instance (COMP9602, 2026).

Running this script writes both the .npz file (for Python) and the .mat file
(for MATLAB).  The parameter s is the number of nonzero entries of the
reference recipe x_ideal; it is not the iteration index k.
"""
from pathlib import Path

import numpy as np
from scipy.io import savemat


def make_instance(n, m, s, u, seed=9602):
    rng = np.random.default_rng(seed)
    A = rng.standard_normal((m, n))
    A /= np.linalg.norm(A, axis=1, keepdims=True)
    x_ideal = np.zeros(n)
    x_ideal[:s] = 1.0 / s
    b = A @ x_ideal + rng.uniform(-0.05, 0.05, size=m)
    lower = np.zeros(n)
    upper = np.full(n, u)
    return A, b, lower, upper, x_ideal


def main():
    here = Path(__file__).resolve().parent
    specs = {
        "test": (5, 20, 2, 0.30),
    }
    for name, (n, m, s, u) in specs.items():
        A, b, lower, upper, x_ideal = make_instance(n, m, s, u)
        np.savez(here / f"{name}.npz", A=A, b=b, lower=lower,
                 upper=upper, x_ideal=x_ideal)
        savemat(here / f"{name}.mat",
                {"A": A, "b": b, "lower": lower, "upper": upper,
                 "x_ideal": x_ideal})
        print(f"{name}: n={n} m={m} s={s} u={u}")
        print("  b[:5] =", np.array2string(b[:5], precision=10))
        print("  F(x_ideal) =", np.max(np.abs(A @ x_ideal - b)))


if __name__ == "__main__":
    main()
