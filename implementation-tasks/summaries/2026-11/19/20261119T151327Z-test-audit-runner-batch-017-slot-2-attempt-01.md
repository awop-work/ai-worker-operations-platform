# test-audit-runner-batch-017 実行Summary

- Task: test-audit-runner-batch-017
- Worker: slot-2
- Attempt: 6a8ae48a-7154-4a1a-b165-938536ef7488
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:13:27.779Z

## 実行結果

独立した静的監査: 18のtest宣言から26 runtime cases。主分類 A=23、D=3、B=C=E=F=U=0。Dは実行されないという意味ではなく、個別faultのguardが壊れても別の拒否経路で通るという意味。Aは確認できた具体的な検出境界に基づく保持候補であり、全Repositoryについて数学的な唯一性を証明したものではない。テスト実行・ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象3 testファイル、package.json、.github/workflows/ci.yml、関連runtime・fixture・requirements: 完了。実行ケース数は登録文とループを手動展開。テスト実行は禁止のため未実施。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:72-76 はcompile後にunitを実行し、package.json:21-23 のunit globは対象3ファイルの生成JSを含む。条件付きskipは対象宣言にない。CIが実際に成功したかは未確認。spec requirements/05-local-runner.md:98-119 は期限内停止・Checkpointと再接続時の照合を要求する。
- 報告（未検証）: 相関ファイル tests/unit/awop-01-06-prop-correlation-runner.test.ts は6宣言/6ケース。:132 A — 同一operationで異なるtaskに変更した2回目を拒否しprojection増加なし。:153 A — durable journalの既存task不一致を拒否しprojectionなし。:187 A — payload内Browser requestIdを拒否しprojectionなし。:221 A — stale sessionを拒否しprojectionなし。:233 A — journalが偽装したtransport例外を信用せずDISABLED/process-start-rejected。:249 A — projection callback例外でもreceiptがDISABLED/os-boundary-unavailableとなりcallbackは1回。後者はcallback失敗時の結果を検出するが、成功時との比較そのものは行わない。
- 報告（未検証）: Hostファイル tests/unit/awop-04-13-host-checkpoint.test.ts は3宣言/7ケース。:16 の展開パラメータは task-json、missing-worktree、expired、wrong-runner、session-change。task-json A — 未発行の入力をsave拒否しstore空。missing-worktree A — worktree欠落時create拒否しstore空。expired D — 期限guardを除去してもresolveWorktreeがnullのため別の拒否で合格しうる。wrong-runner D — runner guard除去時も同様。session-change D — assertCurrent例外を除去しても同様。Dの3件も、全拒否が失われて保存された場合などの一般的失敗は検出できるため、価値とguard別の検出欠落は重複する。根拠: 対象:20-27、src/runtime/task-checkpoint-host.ts:264-274,428-432。修正候補は有効なworktreeを用意し、fault固有の拒否を検出できるようにすること。
- 報告（未検証）: Host :48 A — 独立workerの異常終了とhost側Git観測失敗、save未呼出を検出。:63 A — fake timerによる観測期限切れ拒否とsave未呼出を検出。ただしworker終了そのものはassertしていない。両者は実workerを使うが、同じ境界・faultをカバーする安定したunit代替を確認できずEとはしない。
- 報告（未検証）: Normalファイル tests/unit/awop-04-13-normal-checkpoint.test.ts は9宣言/13ケース。:10 A — 正常contract解析、CANCEL識別、contract freeze。:18 の展開5ケースはいずれもA: pathは余分なhost path、sourceは未知field、contractは不正contract、versionは0、operationはCANCELをそれぞれ拒否。各入力は:19、parserのclosed schemaとoperation検査はsrc/runtime/task-checkpoint-command.ts:36-62。
- 報告（未検証）: Normal :23 A — 正常descriptorに加え、kind=result、scope欠落、repository不一致、project不一致、contractのproject不一致、repositoryIds不一致の6入力を1登録内で検査。:52 A — source getterを実行せず拒否。:53 A — COMPLETEDとコピーされたrelease observationだけではreceipt権限なし、durable化拒否。:59 A — 未完了IOと既期限切れを拒否。ただし遅れて成功するIO自体は検査していない。:63 A — Host receiptなしのCHECKPOINT markerをdurable化拒否。
- 報告（未検証）: Normal :68 A — 1登録内で OPERATION_JOURNAL_READ_FAILED と OPERATION_JOURNAL_STORAGE_INVALID の2入力についてsource読取失敗を拒否しlist/saveなし。:97 A — 1登録内でinterrupted、canceled、timed out、unstarted、failed status、missing safe stop、held resource、checkpoint completed、checkpoint interruptedの9入力と期待値を検査。これらの内側ループは個別test登録ではない。
- 報告（未検証）: 静的な比較: tests/integration/awop-01-06-prop-correlation-runner.test.ts:22 は正常projectionであり、不正requestId拒否と同一faultではない。tests/integration/awop-04-13-host-checkpoint.test.ts:74 は有効な別fixtureでstale session拒否も検査するが、対象session-changeケースの独立検出欠落を解消しない。具体的な同境界・同結果・同faultの代替を確認できないためBを付与せず、互換性や動的参照の調査なしにFも付与しない。
- 報告（未検証）: 基準commitは会話提供の開始時git statusでceec19cと一致するが、現在のGit HEADや途中変更はツール上で確認できていない。後続変更の証拠は見つかっていないことと、存在しないことは別である。

## Follow-up

- Dの3ケースについて、有効なworktree fixtureを使ってそれぞれのguardを除去した場合に失敗することを検証する。
- より厳密な全Repository重複判定または現在HEADの照合が必要なら、別途read-onlyのGit差分確認と追加調査を実施する。
