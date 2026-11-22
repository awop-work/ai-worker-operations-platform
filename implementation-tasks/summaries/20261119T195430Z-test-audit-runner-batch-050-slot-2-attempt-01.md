# test-audit-runner-batch-050 実行Summary

- Task: test-audit-runner-batch-050
- Worker: slot-2
- Attempt: 896ed0cf-87c5-4492-8032-2ddeb04ab837
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:54:30.976Z

## 実行結果

静的調査結果。対象は test 宣言11件、登録されるケース11件。ループやデータ駆動の登録はなく、展開パラメータはない。主分類は A 10、U 1、B/C/D/E/F 各0。A は調査した近接テストとの差を踏まえた判定であり、全リポジトリでの形式的な一意性の証明ではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、package.json、tsconfig.test.json、CI workflow、関連仕様・近接テスト: 完了。テストやコマンドは実行していない。CI 実行実績とテストの成否は未確認。

## Findings

- 報告（未検証）: 実行経路: package.json:15,21-22 と tsconfig.test.json:3-8 によりコンパイル後の unit glob に対象が含まれ、.github/workflows/ci.yml:72-76 が実行する。先行ステップの成功と runner の可用性が前提で、実際の CI 成功は未確認。実行対象かどうかと A–F の価値は独立して重なり得る。
- 報告（未検証）: 根拠: requirements/09-interface-and-artifacts.md:218-228 は手動確認、送信直前の本文・metadata検査、検出・検査不能時の送信禁止を要求。implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-09-R2-pr94-scanner-composition.md:30-36 は手動 Preview と Scanner／Transport の接続を要求する。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:97 — A: manual Preview confirm uses C0/C2 and passes the exact body plus metadata to Transport。confirm から実 Scanner composition を通し、Queue 1回、detector の本文・シリアライズ metadata、Transport 本文・digest、応答を検査。特に手動経路の接続境界が対象。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:152 — A: DETECTED Preview data never reaches Transport。detector の DETECTED により confirm を拒否し送信0回、Queue 1回を検査。検出器自体はスタブであり、実際のパターン検出のテストではない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:176 — A: real composition keeps an uncertain transport failure blocked on retry。送信例外後に再 confirm しても送信が1回のままであることと既共有拒否を検査し、不確実な配送の二重送信を防ぐ。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:203 — A: real composition retries a Preview after the missing transport sender is restored。scan 中に sender を消した場合は送信せず、復元後に成功し、さらに重複 confirm を拒否する復旧・冪等性を検査。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:232 — A: public Preview sender values are responses and thrown outcomes remain uncertain。複数動作を検査: 失敗 scan から入力を取得し、失敗を装う返り値オブジェクトは通常応答として返され、同じオブジェクトを throw すると再試行しても sender は1回しか呼ばれない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:255 — A: FAILED detector results never reach Transport。detector 例外時に confirm が拒否され Transport 0回、Queue 3回であることを検査。主価値は手動 composition 全体の fail-closed、回数検査も含む。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:276 — A: Queue failure is fail-closed for manual Preview sharing。Queue 自体の例外という別の障害で confirm を拒否し Transport 0回、Queue 3回を検査。detector 例外とは故障境界が異なる。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:295 — U: invalid composition configuration throws and invalid sender rejects without sending。null scanner の構成拒否と不正 sender の Promise 拒否という2入力を検査するが、独立した重要契約か、同一境界の代替があるかは証拠不足。テスト名と異なり sender 呼出し回数を直接検査しない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:306 — A: composition retries explicitly unsent failures without completing。明示 not-sent 失敗を2回送信し BLOCKED／SEND_FAILED、scan 1回、Queue 1回を検査。tests/unit/awop-09-09-secret-scanner-retry.test.ts:166-184 は下位 retry 境界に類似するが、composition API と scan／Queue 回数を同じようには検査しないため B と断定しない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:324 — A: composition blocks a throwing sender without leaking its exception。送信例外時 BLOCKED／SEND_FAILED、再送なし、Queue 1回、返却結果に例外文字列がないことを検査。tests/unit/awop-09-09-secret-scanner-retry.test.ts:1303-1329 は下位 retry の不確実な配送を検査するが、同一 composition 応答の秘匿性を検査しない。
- 報告（未検証）: tests/unit/awop-09-09-secret-scanner-composition.test.ts:341 — A: composition suppresses duplicate sends when the Queue throws after delivery。Queue が送信後に例外を投げても最初の送信済みを保ち、重複要求の再送を抑止し、quarantine なし・例外非開示を検査。tests/unit/awop-09-09-secret-scan-quarantine.test.ts:427-458 は scanner 単体の送信後 Queue 異常を検査するが、composition の2回目要求による重複抑止まで同一ではない。
- 報告（未検証）: 既知 baseline は依頼で指定された ceec19caf5a86c11c8bd5c9709473338aa5586ae。提示された開始時 git status の短縮 HEAD は ceec19c と一致するが、作業中の Git HEAD／差分は独立に検証していない。後続変更の証拠は見つかっていない。

## Follow-up

- なし
