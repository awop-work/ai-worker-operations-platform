# portproof-verification-consumers 実行Summary

- Task: portproof-verification-consumers
- Worker: slot-3
- Attempt: 9297071d-6475-41f5-a05e-40b4970c6359
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:33:21.567Z

## 実行結果

指定された両コミットの許可範囲を静的検索したが、getCurrentVerification の定義・呼出を特定できなかった。Impact／Snapshot を保存済みデータから読む一部の経路は確認したが、全正規呼出、旧版の現在状態再計算条件、最終応答の差は確定できない。

## 変更Path

- なし

## 検証

- git grep -n -i -E 'getCurrentVerification|current.?verification|verified.?snapshot' 26d9455 81a55d6 -- src crates/awop-control-plane tests: getCurrentVerification と current verification の一致なし。Verified Snapshot に関連する別経路は検出した。静的検索のみで、テストは実行していない。
- git diff --stat 26d9455 81a55d6 -- src/control-server/persistence/task-impact-workflow-repository.ts src/control-server/persistence/map-change-approval-reader.ts tests/unit/awop-08-06-verified-impact-workflow.test.ts: 対象3ファイルに両コミット間の差分なし。

## Findings

- 報告（未検証）: 確認した事実: 26d9455 の src/control-server/persistence/task-impact-workflow-repository.ts:122 では、read が Project 範囲の Impact を読み、validation ID がある場合に保存済み Snapshot を取得して組み合わせる。同:135 と task-impact-workflow-prisma.ts:63、:75 は Impact 行と VERIFIED_IMPACT Evidence 行の読み出しを示す。この read 自体は現在のコード状態を再計算しない。対象ファイルは 81a55d6 でも同一。
- 報告（未検証）: 確認した事実: 26d9455 の src/control-server/persistence/map-change-approval-reader.ts:963、:981 は、Map Change Approval の対象 Impact が VERIFIED で validation Evidence ID を持つ場合に上記 read を呼び、Snapshot が CONFIRMED であることなどを確認する。これは承認評価の経路であり、getCurrentVerification の通常読出しと同一とは確認できない。
- 報告（未検証）: 確認した事実: 81a55d6 の crates/awop-control-plane/src/browser_dashboard_map_approval.rs:388、:417 は、承認表示のため Task Impact と同一 Project・Task・restore generation の CONFIRMED Evidence を取得する。同:294 は保存された Impact と Snapshot の対応を検査する。この経路も getCurrentVerification と同一である証拠は得られていない。
- 報告（未検証）: 確認した事実: 81a55d6 の crates/awop-control-plane/src/browser_integration_confirm.rs:197 は、現在の Execution・Contract に結び付く SERVER 所有の CONFIRMED VERIFIED_IMPACT Evidence を読み、同:249 で統合確認に使用する。これは統合確認の経路で、通常の検証状態取得として扱う根拠はない。
- 報告（未検証）: 既存試験: 26d9455 と 81a55d6 に共通する tests/unit/awop-08-06-verified-impact-workflow.test.ts:261 は、インメモリ Repository で存在しない Snapshot の read が null になることと、保存した Snapshot を VERIFIED に結び付けることを検査する。DB や getCurrentVerification の応答を検証する試験ではない。
- 報告（未検証）: 未解決: 指定名が別 Repository の公開 API 名、別名のハンドラ、または生成物を指す可能性があるが、許可された範囲内の証拠では対応付けられない。したがって、別機能の比較を目的の API の応答差として断定しない。

## Follow-up

- getCurrentVerification の定義または呼出元のパス、もしくは対応する HTTP endpoint と対象 Repository を提示してください。別 Repository の調査が必要な場合は、その読み取り範囲も指定してください。
