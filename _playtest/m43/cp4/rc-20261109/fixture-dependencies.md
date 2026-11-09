# Release candidate fixture dependency review

All 14 historical fixtures remain in the explicit proposal. They are test inputs, never shipped game scripts. The clean-room suite exercises the preservation chain using these files without access to the local evidence trees.

| Fixture beneath `_playtest/m43/` | Consumer and purpose |
|---|---|
| `cp3/e-a/before.html` | `cp3ea-state`, integrated audio assertions and temporary boundary view: pre-unlock source |
| `cp3/e-a2/before.html` | `cp3ea2-state`, integrated audio assertions and temporary boundary view: pre-admission source |
| `cp3/e-a4/experiment-build.html` | `cp3ea4-state`: optional fixture enables the additional rejected-experiment safety assertions. Retained so fresh checkouts run those assertions too. |
| `cp4/b-p-20261108/prepatch/chargefront.html` | `render-performance-preservation` nested boundary revert |
| `cp4/b-p-20261108/prepatch/source-sha256.txt` | rendering boundary module pins and line-ending view |
| `cp4/b-p-20261108/final/bench/r1-edge-candidate-endless/report.json` | integrated preservation anchors the CP4-C starting snapshot to CP4-B-P browser evidence |
| `cp4/b-r-20261108/cp4b-chargefront.html` | navigation correction state test and temporary boundary view |
| `cp4/b-r-20261108/followup/edge-endless-native/report.json` | integrated preservation anchors CP4-B-P starting snapshot to CP4-B/B-R evidence |
| `cp4/c-20261109/prepatch/chargefront.html` | `squad-formation-preservation` nested boundary revert |
| `cp4/c-20261109/prepatch/source-sha256.txt` | formation boundary module pins and line-ending view |
| `cp4/c-20261109/facility-repeat/edge-after-1/report.json` | integrated preservation anchors CP4-D starting HTML and formation module to CP4-C evidence |
| `cp4/d-20261109/prepatch/chargefront.html` | `squad-support-preservation` top-level boundary revert |
| `cp4/d-20261109/prepatch/source-sha256.txt` | support boundary module pins and line-ending view |
| `cp4/d-20261109/prepatch/squad-formation.js` | support boundary and integrated two-line fire-lane flag check |

The snapshots are kept intact. No smaller replacement was introduced, and no test assertion was removed to avoid a dependency. Large benchmark archives, screenshots and complete evidence trees are unnecessary for the integrated Node suite and remain local.

## Additional browser runtime dependencies found during RC audit

`cp3/e-a/runtime/three.js` (Three.js revision 160) and `cp3/e-a/runtime/littlejs.js` (LittleJS 1.18.25) were not tracked at the parent or included in the 208-path proposal. They are explicitly imported by the served test copies in `squad-navigation-browser`, `squad-navigation-corrections`, `squad-formation-browser`, `render-performance` and `helpers/cp4d-session`. They are therefore included byte-identically as two additional required fixtures, with `runtime/LICENSES.txt` preserving their MIT notices. This closes a browser-runner dependency gap without including any full evidence archive or altering production imports. The 14 historical Node/preservation fixtures above are unchanged.
