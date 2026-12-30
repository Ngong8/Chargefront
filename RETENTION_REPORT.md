# Retention report

## Scope and decision rules

The inventory counts regular files in the working tree under `_playtest/m42/` and `_playtest/m43/`, including ignored evidence, plus milestone-named root reports and evidence containers, the CP3-D-R2 and CP3-E progress ledgers, the root R2 recording and its ZIP, and the release licensing checklist considered for relevance. Git history was consulted for provenance. Historical Git blobs and ZIP members are views of the underlying evidence and are outside the physical-file denominator. Other milestones, promotional assets and private attachments are outside scope.

Acceptance was traced to the M4.2 CP4 acceptance gallery and verification manifest, the M4.2 environment and CP3-E ledgers, the M4.3 CP4 owner closure report, and the CP5 execution record, candidate source hash and owner guide. The archive prioritizes named reviewed clips, distinct gameplay states and compact result summaries. It carries selected tests from earlier accepted layers where they document the feature linked by a report. Each video is copied at its original size and bytes.

Exclusion categories are mutually exclusive. SHA-256 duplicate counts are excess filesystem paths across all audited files, with preference given to a retained path. Superseded/baseline/intermediate counts use recognizable iteration markers and the known R2 compilation. Unlabeled alternatives, raw recordings, and extracted stills are included in the additional-media category.

Markdown links to copied artifacts were updated. Remaining historical local references are shown as text when recognized. Text inside manifests retains its original paths. SHA256SUMS.txt covers the retained evidence and the three archive Markdown documents. The checksum file cannot list itself.

## Inventory and retention

| Evidence scope | Original files | Original size | Retained files | Retained size |
| --- | ---: | ---: | ---: | ---: |
| M4.2 | 1,794 | 1,292,226,507 bytes (1,232.36 MiB) | 38 | 15,636,708 bytes (14.91 MiB) |
| M4.3 | 14,108 | 6,267,275,956 bytes (5,976.94 MiB) | 119 | 135,833,757 bytes (129.54 MiB) |
| **Total** | **15,902** | **7,559,502,463 bytes (7,209.30 MiB)** | **157** | **151,470,465 bytes (144.45 MiB)** |

Original tracked paths: 2,700 (515,775,250 bytes (491.88 MiB)). Other original paths: 13,202 (7,043,727,213 bytes (6,717.42 MiB)). Retained totals omit the four new archive control files. Archived Markdown link changes account for the difference between source and archived byte totals.

| Checkpoint | Screenshots | Videos | Markdown reports | Metadata | Archived size |
| --- | ---: | ---: | ---: | ---: | ---: |
| M4.2 CP3-D-R2 | 3 | 0 | 2 | 1 | 3,622,907 bytes (3.46 MiB) |
| M4.2 CP3-E | 4 | 0 | 2 | 2 | 2,761,598 bytes (2.63 MiB) |
| M4.2 CP4 | 14 | 0 | 5 | 5 | 9,252,203 bytes (8.82 MiB) |
| M4.3 CP0-CP2 | 0 | 0 | 2 | 2 | 121,908 bytes (0.12 MiB) |
| M4.3 CP3 | 1 | 0 | 12 | 2 | 2,798,445 bytes (2.67 MiB) |
| M4.3 CP4 | 5 | 22 | 36 | 6 | 121,825,675 bytes (116.18 MiB) |
| M4.3 CP5 | 8 | 6 | 4 | 13 | 11,087,729 bytes (10.57 MiB) |

## Exclusions

| Reason | Paths | Source size |
| --- | ---: | ---: |
| Additional media, extracted frames and raw recordings | 6,685 | 4,456,271,247 bytes (4,249.83 MiB) |
| Additional reports, fixtures, galleries and verbose receipts | 2,575 | 395,991,122 bytes (377.65 MiB) |
| Evidence ZIPs and other containers | 14 | 841,992,205 bytes (802.99 MiB) |
| Exact SHA-256 duplicates | 1,515 | 211,230,362 bytes (201.44 MiB) |
| Logs, diagnostics and temporary machine state | 1,431 | 17,765,740 bytes (16.94 MiB) |
| Source snapshots, scripts and harnesses | 296 | 44,426,670 bytes (42.37 MiB) |
| Superseded, baseline, or intermediate variants | 3,229 | 1,440,363,662 bytes (1,373.64 MiB) |

- The root R2 review recording is the earlier weapons/UI compilation (confirmed from its opening card and CP4-M-R2 review evidence). CP4-M-R3 and final CP5 fixtures give later coverage. Its single-member ZIP is a redundant container.
- ZIP member bytes were compared by SHA-256 against the loose inventory. None of the 14 containers had a ZIP-only video. The root CP3-E ZIP is byte-identical to the blob on the existing GitHub review branch at `31ddc33`.
- The older CP4-H ending videos predate CP4-I and CP4-J camera revisions. CP4-J chapter-linked masters supply the latest owner-accepted CP4 endings. The earlier CP4-M-R5 placeholder-audio clip was superseded by M-R6.
- The CP5 OA-02 documentary timeline and final CP5 ending stills cover different parts of the record. Extracted OA-02 frame sequences and large raw final-suite traces were omitted. No CP5 OA-02 final-candidate movie was identified in the audited files.
- The CP4 closure and CP5 report preserve the release-readiness and rights status. Private attachments, separate runtime music and audio assets, owner concept sheets, and machine/browser state were outside the archive.

## GitHub size exceptions

No selected artifact exceeds GitHub’s 100 MiB regular Git file limit.

Large redundant ZIPs and raw recordings are counted in the exclusion categories above. The archive uses ordinary Git blobs. [GitHub file limits](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).
