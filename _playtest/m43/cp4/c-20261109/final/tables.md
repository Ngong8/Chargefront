### edge simulation (before → after)

| Scenario | Pre-change | CP4-C |
|---|---|---|
| openRecovery | formed 12.83 s, swaps 0, slot-in-solid 0 | formed 12.83 s, swaps 0, slot-in-solid 0 |
| corridor | slots in solid 1172 ticks, compressed 0 ticks, expand 0 s, min pair 2.61 m, crowd 0 s | slots in solid 0 ticks, compressed 734 ticks, expand 2.27 s, min pair 2.52 m, crowd 0 s |
| corridorNarrow | slots in solid 1172, compressed 0, expand 0 s, min pair 0.95 m, crowd 0.63 s | slots in solid 0, compressed 799, expand 3.13 s, min pair 2.1 m, crowd 0 s |
| doorway | slots in solid 64, compressed 0, expand 0 s, min pair 1.82 m | slots in solid 0, compressed 240, expand 3.05 s, min pair 2.1 m |
| doorwayNarrow | slots in solid 64, compressed 0, expand 0 s, min pair 1.45 m | slots in solid 0, compressed 240, expand 3.05 s, min pair 2.1 m |
| combatToFollow | engaged 1041 ticks, regroup 0.47 s, modes FOLLOW/FOLLOW/FOLLOW | engaged 1041 ticks, regroup 0.45 s, modes FOLLOW/FOLLOW/FOLLOW |
| playerLeavesDuringEngagement | all near player after 25.4 s, stall 0.55 s | all near player after 24.82 s, stall 0.55 s |
| pursuitMemory | pursuit ended 2.53 s, max dist from moving player 35.02 m | pursuit ended 2.53 s, max dist from moving player 35.02 m |
| evasionTether | straggler progress -1.72 m, duty 0.52, detour plans 32, arrived true | straggler progress 27.56 m, duty 0.4, detour plans 3, arrived true |
| holdRevive | anchor error 43.47 m, walked back 42.72 m | anchor error 0 m, walked back 0 m |
| reviveAssist | gap 49.17 m, rejoined 10.3 s, regroup false | gap 49.17 m, rejoined 10.3 s, regroup true |
| combatDuringFollow | engaged true, regroup 1.27 s, mode changes 2/2/2 | engaged true, regroup 1.27 s, mode changes 2/2/2 |
| reversal | min dist to commander 0.03 m, swaps 2, path 81.7/81/76.4, formed 0.22 s | min dist to commander 1.37 m, swaps 4, path 84.2/77.3/79.5, formed 0.35 s |
| modeFlicker | mode changes 38/27/15, slot travel 137.66 m | mode changes 1/1/1, slot travel 4.5 m |
| combatSpotBlocked | ROOK 34.48 m from target (spot 396.5,415.2) | ROOK 16.1 m from target (spot 421.91,415.49) |
| defenseRegroup | DEFEND true, RECOVER false, regroup 4.48 s | DEFEND true, RECOVER true, regroup 4.48 s |
| holdToAssistOpen | regroup 9.68 s, modes FOLLOW / FOLLOW / FOLLOW | regroup 9.68 s, modes FOLLOW+RECOVER / FOLLOW+RECOVER / FOLLOW+RECOVER |
| roleSpacing | engaged mean 15.97/23.2/34.31 vs preferred 13/22/34 | engaged mean 16.06/23.2/34.31 vs preferred 13/22/34 |
| roleSpacingEndless | engaged mean 19.64/25.39/33.79 vs preferred 18/26/34 (scatter/arc/rifle) | engaged mean 19.64/25.39/33.79 vs preferred 18/26/34 (scatter/arc/rifle) |

### edge native input (before → after)

| Scenario | Pre-change | CP4-C |
|---|---|---|
| commands | SPREAD 12.29 m, ASSIST 5.14 m, HOLD drift 0 m, HOLD→ASSIST 7.63 s | SPREAD 12.29 m, ASSIST 5.14 m, HOLD drift 0 m, HOLD→ASSIST 7.81 s |
| rapidSwitch | final assist, dist 5/5.06/7.75, max step 0.33, plans 45 | final assist, dist 4.99/5/7.75, max step 0.33, plans 47 |
| holdToAssistFacility | arrived 13.22 s, crowd 0.95 s, stall 1.56 s, min pair at doors 1.1 m, plans 42/2 failed | arrived 13.75 s, crowd 0.9 s, stall 1.1 s, min pair at doors 1.05 m, plans 49/2 failed |
| doorChangeDuringTransition | crossed locked 0, arrived after unlock 3.73 s, stall 5.2 s | crossed locked 0, arrived after unlock 3.75 s, stall 5.21 s |
### firefox simulation (before → after)

| Scenario | Pre-change | CP4-C |
|---|---|---|
| openRecovery | formed 12.83 s, swaps 0, slot-in-solid 0 | formed 12.83 s, swaps 0, slot-in-solid 0 |
| corridor | slots in solid 1172 ticks, compressed 0 ticks, expand 0 s, min pair 2.61 m, crowd 0 s | slots in solid 0 ticks, compressed 734 ticks, expand 2.27 s, min pair 2.52 m, crowd 0 s |
| corridorNarrow | slots in solid 1172, compressed 0, expand 0 s, min pair 0.95 m, crowd 0.63 s | slots in solid 0, compressed 799, expand 3.13 s, min pair 2.1 m, crowd 0 s |
| doorway | slots in solid 64, compressed 0, expand 0 s, min pair 1.82 m | slots in solid 0, compressed 240, expand 3.05 s, min pair 2.1 m |
| doorwayNarrow | slots in solid 64, compressed 0, expand 0 s, min pair 1.45 m | slots in solid 0, compressed 240, expand 3.05 s, min pair 2.1 m |
| combatToFollow | engaged 1041 ticks, regroup 0.47 s, modes FOLLOW/FOLLOW/FOLLOW | engaged 1041 ticks, regroup 0.45 s, modes FOLLOW/FOLLOW/FOLLOW |
| playerLeavesDuringEngagement | all near player after 25.4 s, stall 0.55 s | all near player after 24.82 s, stall 0.55 s |
| pursuitMemory | pursuit ended 2.53 s, max dist from moving player 35.02 m | pursuit ended 2.53 s, max dist from moving player 35.02 m |
| evasionTether | straggler progress -1.72 m, duty 0.52, detour plans 32, arrived true | straggler progress 27.56 m, duty 0.4, detour plans 3, arrived true |
| holdRevive | anchor error 43.47 m, walked back 42.72 m | anchor error 0 m, walked back 0 m |
| reviveAssist | gap 49.17 m, rejoined 10.3 s, regroup false | gap 49.17 m, rejoined 10.3 s, regroup true |
| combatDuringFollow | engaged true, regroup 1.27 s, mode changes 2/2/2 | engaged true, regroup 1.27 s, mode changes 2/2/2 |
| reversal | min dist to commander 0.03 m, swaps 2, path 81.7/81/76.4, formed 0.22 s | min dist to commander 1.37 m, swaps 4, path 84.2/77.3/79.5, formed 0.35 s |
| modeFlicker | mode changes 38/27/15, slot travel 137.66 m | mode changes 1/1/1, slot travel 4.5 m |
| combatSpotBlocked | ROOK 34.48 m from target (spot 396.5,415.2) | ROOK 16.1 m from target (spot 421.91,415.49) |
| defenseRegroup | DEFEND true, RECOVER false, regroup 4.48 s | DEFEND true, RECOVER true, regroup 4.48 s |
| holdToAssistOpen | regroup 9.68 s, modes FOLLOW / FOLLOW / FOLLOW | regroup 9.68 s, modes FOLLOW+RECOVER / FOLLOW+RECOVER / FOLLOW+RECOVER |
| roleSpacing | engaged mean 15.97/23.2/34.31 vs preferred 13/22/34 | engaged mean 16.06/23.2/34.31 vs preferred 13/22/34 |
| roleSpacingEndless | engaged mean 19.64/25.39/33.79 vs preferred 18/26/34 (scatter/arc/rifle) | engaged mean 19.64/25.39/33.79 vs preferred 18/26/34 (scatter/arc/rifle) |

### firefox native input (before → after)

| Scenario | Pre-change | CP4-C |
|---|---|---|
| commands | SPREAD 12.29 m, ASSIST 5.14 m, HOLD drift 0 m, HOLD→ASSIST 7.88 s | SPREAD 12.29 m, ASSIST 5.14 m, HOLD drift 0 m, HOLD→ASSIST 7.76 s |
| rapidSwitch | final assist, dist 4.98/5.05/7.75, max step 0.41, plans 52 | final assist, dist 4.98/4.93/7.75, max step 0.33, plans 53 |
| holdToAssistFacility | arrived 13.09 s, crowd 0.61 s, stall 1.39 s, min pair at doors 1.14 m, plans 40/2 failed | arrived 13.52 s, crowd 1.35 s, stall 1.43 s, min pair at doors 0.54 m, plans 48/1 failed |
| doorChangeDuringTransition | crossed locked 0, arrived after unlock 3.84 s, stall 5.27 s | crossed locked 0, arrived after unlock 3.86 s, stall 5.21 s |

### Combined squad AI/navigation cost per rendered frame (ms) and frame times

| Browser | Run | Workload | Frames | Squad p50 | p95 | p99 | max | mean | Frame p95 | Frame mean |
|---|---|---|---|---|---|---|---|---|---|---|
| edge | after-1 | campaign-m3-hall-12-enemies | 711 | 0.2 | 0.4 | 0.6 | 2.9 | 0.22 | 17 | – |
| edge | after-2 | campaign-m3-hall-12-enemies | 735 | 0.2 | 0.4 | 0.5 | 4.1 | 0.22 | 16.9 | – |
| edge | before-1 | campaign-m3-hall-12-enemies | 735 | 0.2 | 0.4 | 0.7 | 3.6 | 0.21 | 17 | – |
| edge | before-2 | campaign-m3-hall-12-enemies | 739 | 0.2 | 0.4 | 0.7 | 3.2 | 0.22 | 16.9 | – |
| edge | after-1 | endless-12-enemies | 731 | 0.1 | 0.3 | 0.4 | 0.6 | 0.15 | 16.9 | – |
| edge | after-2 | endless-12-enemies | 697 | 0.1 | 0.3 | 0.5 | 0.6 | 0.16 | 17.4 | – |
| edge | before-1 | endless-12-enemies | 738 | 0.1 | 0.2 | 0.3 | 0.9 | 0.13 | 17 | – |
| edge | before-2 | endless-12-enemies | 740 | 0.1 | 0.2 | 0.3 | 1.4 | 0.14 | 16.9 | – |
| firefox | after-1 | campaign-m3-hall-12-enemies | 531 | 0 | 1 | 1 | 2 | 0.23 | 33.3 | – |
| firefox | after-2 | campaign-m3-hall-12-enemies | 526 | 0 | 1 | 1 | 2 | 0.23 | 33.3 | – |
| firefox | before-1 | campaign-m3-hall-12-enemies | 503 | 0 | 1 | 2 | 3 | 0.21 | 33.3 | – |
| firefox | before-2 | campaign-m3-hall-12-enemies | 523 | 0 | 1 | 2 | 3 | 0.22 | 33.3 | – |
| firefox | after-1 | endless-12-enemies | 508 | 0 | 1 | 2 | 3 | 0.18 | 33.4 | – |
| firefox | after-2 | endless-12-enemies | 548 | 0 | 1 | 1 | 3 | 0.16 | 33.3 | – |
| firefox | before-1 | endless-12-enemies | 518 | 0 | 1 | 1 | 2 | 0.12 | 33.3 | – |
| firefox | before-2 | endless-12-enemies | 526 | 0 | 1 | 1 | 2 | 0.12 | 33.4 | – |
