## Doorway visibility leak test (culling on vs off, pixel comparison)
| Browser | Scene | Door modes | Poses compared | Leaks | Errors | completed |
|---|---|---|---|---|---|---|
| edge | m2 | natural/open/closed | 5424 | 0 | 0 | true |
| edge | m3 | natural/open/closed | 5424 | 0 | 0 | true |
| edge | m4 | natural/open/closed | 5424 | 0 | 0 | true |
| firefox | m2 | natural/open/closed | 5424 | 0 | 0 | true |
| firefox | m3 | natural/open/closed | 5424 | 0 | 0 | true |
| firefox | m4 | natural/open/closed | 5424 | 0 | 0 | true |

Total: 32544 pose comparisons, 0 leaks.

## Minimap equivalence (candidate vs pre-CP4-B-P reference drawMinimap)
| Browser | Scene | Points | Mismatched | Errors |
|---|---|---|---|---|
| edge | m2 | 557 | 0 | 0 |
| edge | endless | 557 | 0 | 0 |
| firefox | m2 | 557 | 0 | 0 |
| firefox | endless | 557 | 0 | 0 |
