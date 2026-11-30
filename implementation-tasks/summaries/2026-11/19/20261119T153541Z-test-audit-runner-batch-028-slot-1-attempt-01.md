# test-audit-runner-batch-028 実行Summary

- Task: test-audit-runner-batch-028
- Worker: slot-1
- Attempt: a49ec20d-d28f-4f84-9f1d-9d6c4393f891
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:35:41.460Z

## 実行結果

静的監査: test宣言18件、登録時の動的生成0件、予定runtime case 18件。主分類はA 17件、U 1件、B/C/D/E/F 各0件。Aは重要な契約・安全性の検出を根拠とし、リポジトリ全体で同等の代替が存在しないことまで証明したものではない。

## 変更Path

- なし

## 検証

- 静的確認: 対象2ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連requirementsと時間・並列数定数: 確認済み。制約によりテスト、コード、gitコマンドおよび外部接続は実行していない。

## Findings

- 報告（未検証）: 実行状況と価値は別軸で重なり得る。CIのコンパイルとunit実行は .github/workflows/ci.yml:72-76、対象globはpackage.json:21-23、TypeScriptの対象はtsconfig.test.json:2-8。両ファイルは静的にCI収集対象で、個別skipや条件付き登録は見当たらない。ただし実CI成功や実行結果は未確認であり、Dとは判定しない。
- 報告（未検証）: 根拠要件: requirements/05-local-runner.md:84-88 は別枠とScannerの初期値2・範囲1–4、同:94-98 は10秒送信と60秒Lease失効を規定。requirements/12-acceptance-scenarios.md:87-89,275 も関連する。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:28 | Queue receipts bind the gate's target and current generation | A | 同一認可の一致、無効オブジェクト・別Task・世代変更の不一致、別Repository bindingおよび偽造bindingの不成立を検出する。認可receiptとstale世代の境界。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:77 | dependency failures fail closed without exposing their detail | A | generation/credential/projectの例外を一つのテスト内で反復し、固定エラー・処理未開始・重い枠未使用を確認。固定メッセージの照合により例外詳細を出さないことも検出する。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:96 | closing the queue rejects waiting scans while allowing the running scan to finish | A | concurrency 1で待機scanはcloseエラーかつ未開始、実行中scanは正常完了するcleanup境界。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:111 | closing during the final generation check prevents a queued scan from starting | A | 2回目の世代確認中にcloseし、待機scanの開始を防ぎ閉鎖エラーを返す非同期競合。2回目のreadという同期手段は実装依存だが、検出対象はcloseと開始の安全境界。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:272 | keeps Heartbeat and Artifact work outside the one heavy Execution slot | A | 重い処理が占有中でもHeartbeat・Artifact・scanが完了し、重い処理が解放される。軽量処理分離の要件に対応。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:309 | rejects a second heavy Execution before its injected function starts | A | 2件目はbusyで未開始、1件目完了後に枠解放・次の処理開始を確認する上限と回復。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:336 | limits the dedicated Secret Scanner queue to its configured concurrency | A | concurrency 2で4件を投入し、同時実行最大2、待ち2、解放後の順次dispatch、結果と枠・queueの最終解放を確認する。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:386 | uses the default scanner concurrency and accepts only the one-to-four range | A | defaultおよび有効範囲、0・5・1.5・NaN・Infinityの拒否を確認。ただしdefaultと範囲の期待値は実装からimportした定数を使用するため、定数自体が誤変更されても全ての要件違反を検出できるとは限らない。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:416 | does not start new work after Credential or Project authorization is lost | A | credential喪失時のheavy/artifact/scan、project拒否時のheavy/artifact/scan/lightweight heartbeatで拒否と処理未開始を確認。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:490 | rechecks a queued scanner at dispatch after authorization changes | A | 実行枠待ち中にcredentialが失効するとdispatch時に拒否・未開始となり、使用枠が解放される。
- 報告（未検証）: tests/unit/awop-05-05-execution-slots-queue.test.ts:519 | rejects a scope record from another Project before starting work | A | 別Projectのrecordを入力invalidで拒否し、処理未開始と認可port未呼出を確認するProject境界。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:155 | sends Heartbeat and Lease every 10 seconds without consuming a heavy execution slot | A | fake clockで期日前未送信、期日と次周期のHeartbeat/Lease、stopLease後のHeartbeat継続、stop時timer解放を確認。ただし実際のheavy slotとの分離はこのテストでは構成されず、queue側:272が別途確認する。また時間定数を期待値に使うため定数自体が10秒から変わる回帰は検出しない。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:187 | an early timer callback is rescheduled at the clock boundary | U | fake clockで期日前callbackを発火し送信せずtimerを再設定し、期限到達後に送信する。clockの早期発火が実環境・公開契約上どれほど重要か、同じ境界を検出する代替の有無は未確定。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:202 | a delayed Heartbeat send never overlaps and skips missed deadlines | A | 未完了Heartbeatの重複送信を防ぎ、完了後に次の期日まで待つ長時間送信時の回復動作。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:227 | Session promotion clears the old Lease timer and requires an explicit Lease for the new Session | A | session切替時に古いLeaseを破棄して暗黙の更新を止め、新sessionで明示的に再開始したLeaseだけを送信するstale session境界。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:256 | keeps the Lease through 10-50 seconds of renewal failures and loses it at 60 seconds | A | 継続更新失敗で期限前はactiveを保持し期限時にRENEWAL_FAILEDを1件通知。時間の期待値もimport定数に依存し、60秒定数そのものの変更は検出しない。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:286 | a successful renewal resets the continuous failure window | A | 50秒失敗後に成功し、再び連続失敗しても新しい期間で失効する回復境界。loss通知も確認。
- 報告（未検証）: tests/unit/awop-05-05-heartbeat-lease.test.ts:323 | rejects malformed Lease identity before scheduling it | A | 空executionIdを拒否しactiveLeaseを作らない入力identity境界。
- 報告（未検証）: 登録時のloopやdata-driven展開はない。テスト本体内の反復は追加ケースを登録しない。queue:77はgeneration/credential/project、queue:336はscan index 0/1/2/3、queue:386は有効concurrency 1/2/3/4と無効 0/5/1.5/NaN/Infinity。heartbeat:256は10/20/30/40/50秒を反復し60秒を別確認、heartbeat:286は成功前10–50秒と成功後10–50秒を反復し60秒を別確認。時間値は現在のsrc/transport/heartbeat-lease.ts:15-17の定数に基づく。
- 報告（未検証）: B/Eの根拠となる同一入力境界・観測結果・故障を備えた具体的な代替テストは確認していないため指定しない。C/Fも不要・到達不能の十分な根拠なし。現在のブランチ先頭について提供された短縮ID ceec19cは指定baselineと整合するが、実git状態や完全なcommit IDは独立検証していない。

## Follow-up

- なし
