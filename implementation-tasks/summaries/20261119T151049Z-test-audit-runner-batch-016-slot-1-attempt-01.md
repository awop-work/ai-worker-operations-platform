# test-audit-runner-batch-016 実行Summary

- Task: test-audit-runner-batch-016
- Worker: slot-1
- Attempt: 868a6e10-f323-49f5-8a81-3fa29a1b142e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:10:49.605Z

## 実行結果

静的監査: test() 呼び出し18宣言、ループ展開後46ケース。主分類 A 45、U 1、B/C/D/E/F 0。登録ケースを生成するループと、1ケース内で複数入力を検証するループは区別した。テストは実行していない。Aは確認できた境界に基づく暫定評価であり、リポジトリ全体での唯一性を証明した意味ではない。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索（テスト実行なし）: 対象4ファイル、package.json、CI workflow、関連fixtureおよび要件を確認。実行結果・CI成功は未検証。

## Findings

- 報告（未検証）: 実行経路: package.json:15-23 は unit/transport を test:unit:compiled、integration を test:integration:compiled に含める。.github/workflows/ci.yml:72-95 はコンパイル後、両スイートを実行する。CI対象であることは実行成功の証拠ではない。実行状態と価値分類は別軸であり重複し得る。対象宣言に skip や実行不能条件は見られず D の根拠はない。
- 報告（未検証）: 要求の根拠: spec/requirements/05-local-runner.md:70 は登録解除を確認できない場合の安全停止を要求。spec/requirements/04-workflow.md:100 は本人と対象の関係および Task Contract の範囲検査を要求。spec/requirements/13-decisions.md:26 と :34 は操作ID再送、古いSession等の拒否を規定する。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:23 — A、1ケース: unregister のURL、POST、redirect/cache、binding body、Bearer credentialと、204だけ成功することを確認。ケース内入力は status 204/200/202/302/401/403/500。実HTTPや実DBの検証ではない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:42 — A、1ケース: redirected=true、異なる response URL、timeout の各失敗と timeout 時の abort を確認。これらは個別登録ケースではない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:61 — A、1ケース: status/redirected/url getter の例外を共通エラーに秘匿しabort、さらに status 204/500 の応答後にも abort する。5入力は個別登録ではない。
- 報告（未検証）: tests/integration/runner-self-revocation.test.ts:88 — A、1ケース: HTTP origin と負の restoreGeneration の2入力を、credential 読取・送信より前に拒否。
- 報告（未検証）: tests/transport/finalizer-transport.test.ts:113 — A、1ケース: project scope 不一致で denied、Finalizer 未実行。
- 報告（未検証）: tests/transport/finalizer-transport.test.ts:126 — A、1ケース: 信頼できない例外を安全なエラーに正規化し、プロパティを検査せず、mark しない。内部入力12種（undefined、null、primitive、function、native Error、lookalike Error、copied fields、inherited fields、getters、proxy of issued Error、hostile proxy、revoked proxy）× payload/execute の2境界は個別登録ではない。
- 報告（未検証）: tests/transport/finalizer-transport.test.ts:202 — A、1ケース: sendResult/dispatchAndSend × send/mark failure × 通常Error/偽装code付きErrorの8組で、エラー秘匿、送信とmarkの順、失敗時の配送状態を検査。個別登録ではない。
- 報告（未検証）: tests/transport/http-status.test.ts:5 — A、1ケース: HTTP retryability 境界。内部入力 status→nonretryable は 399→false、400→true、408→false、425→false、429→false、499→true、500→false、NaN→false。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:87 — A、2ケース: CODEX、CLAUDE_CODE の各 authenticated approval が正確な proposal を返し、Journal replay では同じ結果を返し loader/provider を再実行しない。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:104 — A、7ケース: missing、pending、foreign Request、stale Request、foreign Contract、stale Contract、changed body。それぞれ該当する未承認・不一致・古い context に対し SAFE_STOPPED を検査。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:110 — A、6ケース: no authenticated loader、configured approved context、foreign owner、missing consent、revoked owner、stale session。それぞれ信頼済み loader 欠落、未認証設定、所有者・同意・失効・session 境界で SAFE_STOPPED。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:119 — A、4ケース: foreign evidence、out-of-scope path、secret、foreign result identity。各不正な provider output が SAFE_STOPPED となり、result に SYNTHETIC を含まないことを確認。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:126 — U、1ケース: context POST のpath/body、通常応答と session 変更時の拒否を確認。タイトルは authenticated POST と述べるが Authorization header を検査しない。:54-60 の fixture も同じ path/body を検査し、:110 の stale session は host 経由で停止を検査するが、同一境界・故障の完全な代替か未確認。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:146 — A、2ケース: CODEX、CLAUDE_CODE の各 provider が返した完全な承認 Result identity を変更せず保持。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:157 — A、8ケース: CODEX/CLAUDE_CODE × secret、absolute path、relative escape、newline absolute path。custom serializer で context を隠しても元入力の安全走査が SAFE_STOPPED、provider未起動、結果への秘密・absolute path 非漏洩を検査。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:173 — A、1ケース: default Claude approval planning の実子プロセス fixture により read-only tools と空の strict MCP config、承認 instruction/context、および成功を検査。tests/fixtures/approved-plan-provider.ts:6-22 が引数と標準入力を検証。実Claude CLIの挙動は未検証。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:199 — A、2ケース: CODEX、CLAUDE_CODE の各 provider を通した plannedImpact の完全保持と Journal replay、provider 1回起動。
- 報告（未検証）: tests/unit/approved-plan-runner.test.ts:217 — A、5ケース: foreign Project、unapproved Repository、missing Evidence、unapproved Evidence、invalid State の各 plannedImpact が SAFE_STOPPED。
- 報告（未検証）: B/E は同一入力境界・観測結果・故障を持つ特定の代替テストを確認できていないため付与しない。F は互換性や動的参照まで調べた廃止・到達不能の証拠がないため付与しない。CI設定の静的確認と実際のCI結果は別である。
- 報告（未検証）: 指定baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae の完全な現在HEAD照合は実施できていない。提供された開始時履歴の先頭は短縮形 ceec19c であり、後続変更を確認した証拠はないが、同一snapshotの証明にはならない。

## Follow-up

- Uのケースについて authenticated header の検証位置と同一故障を検出する代替テストを調査する場合は、transport の他テストと実装を追加照合する。
- baseline の厳密な現在HEADおよび作業差分は、読み取り可能なGit実行手段で別途確認する。
