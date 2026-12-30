- edge fire: after PASS (3/3 assertions); before-run recorded (4 datasets)
- edge select: after PASS (1/1 assertions); before-run recorded (1 datasets)
- edge ammo: after PASS (9/9 assertions); before-run recorded (10 datasets)
- edge support: after PASS (4/4 assertions); before-run recorded (4 datasets)
- firefox fire: after PASS (3/3 assertions); before-run recorded (4 datasets)
- firefox select: after PASS (1/1 assertions); before-run recorded (1 datasets)
- firefox ammo: after PASS (9/9 assertions); before-run recorded (10 datasets)
- firefox support: after PASS (4/4 assertions); before-run recorded (4 datasets)

| Browser | Run | Workload | Frames | Squad p50 | p95 | p99 | max | mean | Frame p95 |
|---|---|---|---|---|---|---|---|---|---|
| edge | after-1 | campaign-m3-hall-12-enemies | 711 | 0.2 | 0.4 | 0.6 | 5.5 | 0.24 | 16.9 |
| edge | after-2 | campaign-m3-hall-12-enemies | 738 | 0.2 | 0.4 | 0.6 | 1.9 | 0.23 | 16.9 |
| edge | before-1 | campaign-m3-hall-12-enemies | 739 | 0.2 | 0.4 | 0.6 | 3.4 | 0.23 | 16.9 |
| edge | before-2 | campaign-m3-hall-12-enemies | 745 | 0.2 | 0.4 | 0.6 | 1.9 | 0.24 | 16.9 |
| edge | after-1 | endless-12-enemies | 703 | 0.2 | 0.3 | 0.4 | 0.9 | 0.18 | 17 |
| edge | after-2 | endless-12-enemies | 737 | 0.1 | 0.3 | 0.4 | 0.5 | 0.15 | 16.9 |
| edge | before-1 | endless-12-enemies | 739 | 0.1 | 0.3 | 0.4 | 0.7 | 0.15 | 16.9 |
| edge | before-2 | endless-12-enemies | 700 | 0.2 | 0.3 | 0.4 | 0.8 | 0.17 | 17 |
| firefox | after-1 | campaign-m3-hall-12-enemies | 541 | 0 | 1 | 2 | 3 | 0.24 | 33.3 |
| firefox | after-2 | campaign-m3-hall-12-enemies | 529 | 0 | 1 | 2 | 3 | 0.28 | 33.3 |
| firefox | before-1 | campaign-m3-hall-12-enemies | 544 | 0 | 1 | 2 | 4 | 0.23 | 33.3 |
| firefox | before-2 | campaign-m3-hall-12-enemies | 532 | 0 | 1 | 2 | 4 | 0.23 | 33.3 |
| firefox | after-1 | endless-12-enemies | 540 | 0 | 1 | 1 | 2 | 0.12 | 33.3 |
| firefox | after-2 | endless-12-enemies | 521 | 0 | 1 | 1 | 2 | 0.19 | 33.3 |
| firefox | before-1 | endless-12-enemies | 549 | 0 | 1 | 1 | 2 | 0.15 | 33.3 |
| firefox | before-2 | endless-12-enemies | 536 | 0 | 1 | 1 | 2 | 0.13 | 33.3 |

Micro-costs (µs per call):
- edge after-1: aim query 8.23 µs, lane check 1.67 µs
- edge after-2: aim query 10.27 µs, lane check 2.17 µs
- edge before-1: aim query 5.67 µs, lane check – µs
- edge before-2: aim query 2.9 µs, lane check – µs
- firefox after-1: aim query 4.33 µs, lane check 1.67 µs
- firefox after-2: aim query 4.33 µs, lane check 2.67 µs
- firefox before-1: aim query 3 µs, lane check – µs
- firefox before-2: aim query 3.33 µs, lane check – µs
