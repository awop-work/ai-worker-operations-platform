# persistence-followup-expanded-review-20261101 実行Summary

- Task: persistence-followup-expanded-review-20261101
- Worker: slot-1
- Attempt: 4e1c7ea1-cc0c-4c21-8aea-4d612a71a3aa
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T02:32:58.225Z

## 実行結果

追加された3件を前回の16 guard候補と比較した。静的な照合では、評価順序、短絡、返却結果を変える具体的な欠陥は確認されなかった。前回指摘した3箇所はいずれも整理されている。実行検証と全ownerの安全網の網羅的確認は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 manifest.json および指定された2件のpatch: 3件とも契約のSHA-256と一致。9ファイルの現行ソースと候補ファイルもmanifestのbefore／afterに一致した。
- git apply --check persistence-followup-expanded.patch: 成功。さらに現行ソースと候補ファイルから生成した差分がexpanded patchと完全に一致した。
- 前回patch、expanded patch、関連ソース・要件・テストの静的照合: 差分は前回候補への3件の追加であることを確認。テスト、DB、ネットワークは契約に従い使用していない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/human-gate-read-repository.ts:416ではProject IDの不一致を先に判定し、一致時のみHuman Gate IDを読む。両方とも従来と同じfailInvariantを返し、既存のtry/catch内にある。
- 報告（未検証）: 観察: src/control-server/persistence/project-map-read-model-repository.ts:46ではProject IDの不一致時にstatusを読まず、Project一致後にACTIVEを検査する。失敗時の例外も同じである。
- 報告（未検証）: 観察: src/control-server/persistence/project-map-read-model-repository.ts:95のDraft選択は、Project、Repository、Root version、commitの順に比較し、その後binding ID、status、Map version、digestの順に比較する。各比較の左右のproperty読取順、短絡、find／someの走査順と一致時・不一致時の結果は元の式と同じである。これは静的な比較結果である。
- 報告（未検証）: 観察: 前回レビューで保守性上の整理候補としたHuman Gateのidentity照合、RepositoryのProject／ACTIVE照合、Draft／binding選択は今回の追加でそれぞれ分離された。前回の報告は機能欠陥を示すものではなかった。
- 報告（未検証）: テストの限界: tests/project-maps/viewer-progress.test.ts:61と:67は正常なDraftおよび各identity・version不一致を扱い、tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts:761は異なるGate IDを拒否する。ただし、これらの確認だけでは追加3件のgetter読取順や複数条件が同時に不正な場合の優先順を実行時に証明できない。
- 報告（未検証）: 未解決: 前回レビューで残った全9 ownerの認可失効、stale、replay、transactionとテストassertionの完全な対応付け、実DBテストの実行・skip状況は今回も未確認であり、システム全体の要件適合を保証するものではない。

## Follow-up

- 候補適用後、既存の対象テストと必須の専用DB検証を実行する。getterの順序や複数不正時の優先順位を実際に観測する必要がある場合は、既存テストで保護されていない境界に絞って確認する。
