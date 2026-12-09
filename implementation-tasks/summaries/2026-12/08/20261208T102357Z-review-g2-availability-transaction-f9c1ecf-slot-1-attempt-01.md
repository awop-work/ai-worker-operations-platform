# review-g2-availability-transaction-f9c1ecf 実行Summary

- Task: review-g2-availability-transaction-f9c1ecf
- Worker: slot-1
- Attempt: eeb82769-aea3-4ba7-89dd-8fcffbab49a8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:23:57.058Z

## 実行結果

旧11テストを静的なRustテスト証拠に対応付け、PAUSEとClaimの順序、およびheartbeatとRECONCILEの競合回復を優先候補として特定した。指定範囲に実行レポートがなく、各ケースの実行成功や既確認ケースを判定できないため、正確なレポート付きの完全な対応表には至っていない。ファイル変更、DB接続、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- Read-only: git show 26d9455:tests/integration/runner-availability.test.ts; rg/sed on the two specified Rust trees and requirements/05-local-runner.md: 静的照合のみ。DBテストは実行していない。c1の作業ツリーHEADは3b8ce968、v9の作業ツリーHEADは1486710aであり、指定されたce546746およびf9c1ecfと同一コミットであることは未確認。以下のRust行番号はv9作業ツリーのもの。

## Findings

- 報告（未検証）: 旧26d9455 tests/integration/runner-availability.test.ts:115「defaults are unconfigured; setup alone stays paused; only current-session reconcile enables and replays converge」: v9 crates/awop-control-plane/tests/browser_auth_http.rs:5777-5837、5937-5943に初期OFFLINE、setupのPAUSEDと再送、RECONCILE後AVAILABLEの静的証拠。旧テストのDB列デフォルトとRECONCILE再送の一致は未確認。現行はRECONCILE_PREPARATIONを伴う実装差がある。
- 報告（未検証）: 旧:139「PAUSED reads require a fresh current-generation Session and preserve persisted Runner and receipt intent」: v9 browser_auth_http.rs:5788-5800に古いheartbeatでOFFLINEの一例。旧テストの3 intent×境界値・未来・世代・切断・欠落と非変更の行列に相当する証拠は未確認。runner_availability_device.rs:202には30秒境界と現時刻以下の条件があるが、これはdevice側の証拠でありreadの網羅を示さない。
- 報告（未検証）: 旧:184「manual pause survives service recreation, setup replay, additional Repository and reconnect; resume waits for reconcile」: v9 browser_auth_http.rs:5981-6009にPAUSE後setup replayでintent維持、同:1573-1634にPAUSE/RESUME後のPAUSED・NOT_READYと永続化。service再生成、追加Repository、再接続を通した維持は未確認。
- 報告（未検証）: 旧:210「stale versions, foreign Owner, stale Session/Generation and heartbeat boundary reject」: v9 browser_auth_http.rs:1573-1609に同一version競合と他Owner、同:5837-5843、5920-5935、5967-5973に古いheartbeat・session・generationの拒否。30秒ちょうどと30秒超の対になる境界テストは未確認。
- 報告（未検証）: 旧:227「current grant, Repository, membership, permission, Device and Runner revocation are authoritative」: v9 browser_auth_http.rs:5891-5902は別Runnerのgrantを拒否するが、旧テストのgrant、binding、Repository、membership、permission、Device、Runnerの各失効を同じavailability操作で網羅する証拠は未確認。
- 報告（未検証）: 旧:254「PAUSE racing RECONCILE never loses manual intent; optimistic conflicts require a fresh version」: v9 browser_auth_http.rs:5981-6009は両操作を並行させ、409時に新versionでPAUSEし、最終intentとsetup replayを確認。同:1573-1594は同versionのPAUSE競合。旧の並行RESUMEと、その後のdevice RECONCILEの結果は未確認。
- 報告（未検証）: 旧:268「revocation overlapping setup cannot make later reconciliation available」: v9の確認済み範囲には、Runner登録削除とRECONCILEの競合後に401とREVOKEDを検証する対応例は見つかっていない。旧名はsetupと記すが旧:271の実際の並行対象はdevice RECONCILEと登録削除。
- 報告（未検証）: 旧:508「PAUSE before canonical Claim locks prevents all receipt rows; Claim before PAUSE preserves the existing execution」: 対応する両順序のテスト証拠は未確認。現行の通常入口はv9 crates/awop-control-plane/src/runner_task_receipt.rs:40のPOST /api/runner/v1/tasks/claim。serializable transactionは同:298、Runner行のFOR UPDATEは同:269、永続化は同:417。PAUSE側の共有フェンスは追加確認が必要。
- 報告（未検証）: 旧:543「RECONCILE cannot bypass unconfirmed Cancel cleanup」: v9 browser_auth_http.rs:5845-5858に未確認cleanupでRECONCILEがPAUSED、preparationが競合する証拠。requirements/05-local-runner.md:62、104も未確認cleanup中のPAUSEDと受領拒否を要求する。
- 報告（未検証）: 旧:566「concurrent availability reads do not conflict or change the Runner」: 対応する並行readおよびDB行の不変性を両方確認するRustテストは未確認。
- 報告（未検証）: 旧:575「heartbeat retries a real database conflict with availability reconciliation」: v9 crates/awop-control-plane/tests/liveness_database.rs:9-75は並行heartbeatのversion順序を検証するが、RECONCILEとの実競合や公開入口の回復を検証しない。liveness.rs:55-96はsessionとRunnerをFOR UPDATEしheartbeatとversionを更新し、runner_availability_device.rs:176、202はRunnerのFOR UPDATEとsessionのFOR SHAREを使う。旧のPrisma P2034をRustでそのまま期待するのは実装差がある。通常heartbeat入口および競合時の応答・再試行経路は未特定。

## Follow-up

- 正確な実行結果と既確認ケースを識別できる、対象11ケースに限定したバージョン付きレポートを提供してください。確認済みケースは再実行しない。
- 優先バッチ候補: 既存のreceipt DB fixtureを使い、通常のtasks/claim入口でPAUSE先行時にClaim・Lease・Reservation・Execution・Outboxが増えないことと、Claim先行時に既存Executionが維持され最終的にmanual pauseとなることを、Runner行ロックを介した両順序で確認する。fixtureの具体的な再利用箇所とPAUSE側ロックを確定してから実装する。
- 同バッチの第2候補: 既存liveness/availability DB fixtureを使い、実際のheartbeat入口とRECONCILEをロックで重ね、現行の競合解決方式に沿って受理結果と永続heartbeatを確認する。入口とretry責務を先に特定する。
- 実行レポートと指定コミットの対応関係を確認した後、残りのread境界、失効行列、再接続、同時readのうち未確認項目だけを次の有限バッチに絞る。
