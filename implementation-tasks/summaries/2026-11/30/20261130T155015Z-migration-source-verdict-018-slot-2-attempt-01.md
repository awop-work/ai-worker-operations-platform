# migration-source-verdict-018 実行Summary

- Task: migration-source-verdict-018
- Worker: slot-2
- Attempt: d2f70015-48ab-4e3d-a1f7-0e3970dc2fb8
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:50:15.990Z

## 実行結果

指定された2つの固定コミットを確認し、旧15ファイルの入口と配布版の候補を調査した。主要な対応候補は見つかったが、全分岐、失敗時の副作用、通常起動からの呼出経路を照合し切れていないため、個別の完全な移行判定は保留した。ソース比較のみを行い、ファイルは変更していない。

## 変更Path

- なし

## 検証

- git cat-file -t 26d9455; git cat-file -t 81a55d6: 両方とも commit と確認。
- git show / git grep at 26d9455 and 81a55d6: 旧ファイルの関数と配布Rustの候補を読み取り専用で調査。全機能と呼出経路の照合は未完了。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/task-plan-repository-storage.ts:166 | 配布:crates/awop-control-plane/src/request_initial_plan_store.rs:29 | 旧は承認済み最新Contract Version、scope、Taskと依存関係を検証してPlanを永続化する。配布側にPlan・Group・Taskの書込みがあるが、standalone Task、stale version、失敗時rollbackを含む全分岐と呼出元の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/task-plan-repository.ts:144 | 配布:crates/awop-control-plane/src/request_plan_read.rs:258、crates/awop-control-plane/src/request_initial_plan_store.rs:29 | 旧Repositoryの操作・transaction境界に対し、配布側に最新Plan読取と初期Plan保存がある。全公開操作、transaction-bound利用、失敗時の挙動と通常起動への接続を照合する必要がある。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/version-guard.ts:94 | 配布:crates/awop-control-plane/src/runner_task_decision.rs:280、crates/awop-control-plane/src/browser.rs:556 | 旧は条件付き更新でversionを増加し、0件を同一の競合とし、複数件をエラーにする。配布側にversion条件付き更新があるが、旧の利用先ごとの欠損・古い版・未来版の応答と原子性を要確認。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/provider-permission.ts:704 | 配布:crates/awop-control-plane/src/runner_task_provider_audit.rs:9 | 旧は履歴用のPermission snapshotと再検証を実装し、失効やversion不一致では停止効果を返す一方、同ファイル:845で現行CLI起動判断は旧Permission記録に依存しないとしている。配布版の履歴データ読取と停止効果の呼出経路を確認する必要がある。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/runner-transport/runner-availability.ts:143 | 配布:crates/awop-control-plane/src/runner_availability_device.rs:159、crates/awop-control-plane/src/browser.rs:533 | 配布側にはDeviceの認証、scope・Session・cleanup確認と状態更新、およびBrowser側更新がある。旧の全action、認可失効、競合と副作用の一致、および両routeの通常起動への接続を要確認。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/runner-transport/runner-repository-setup.ts:63 | 配布:crates/awop-control-plane/src/runner_repository_setup.rs:20、crates/awop-control-plane/src/runner_session.rs:215 | 配布側はsetup routeを登録している。旧の各要求種別、Runner認証、Project権限、bindingの作成・再利用・失敗時の副作用を実装本体まで照合する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/runner-transport/task-decision-answer.ts:108 | 配布:crates/awop-control-plane/src/runner_task_decision.rs:80 | 旧は要求とprincipalを検証してmutationを呼び、result identityと再開Executionの整合性を確認する。配布側に要求解析と回答更新があるが、拒否理由、再開の有無、mutation後の結果生成失敗時の副作用と呼出元を要確認。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/runner-transport/task-transport.ts:1101 | 配布:crates/awop-control-plane/src/runner_task_events.rs:229、crates/awop-control-plane/src/runner_task_provider_audit.rs:9 | 旧はclaimに加えresult、event、artifact、Git report、heartbeat等のingressと認可を担当する。配布側の個別処理は見つかったが、全message種別、stale・replay、失敗時副作用およびproduction routingの対応を要確認。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/runner-transport/transaction-retry.ts:13 | 配布:crates/awop-control-plane/src/runner_availability_device.rs:159、crates/awop-control-plane/src/runner_availability_device.rs:244、crates/awop-control-plane/src/browser.rs:612 | 旧はSerializable transaction全体を競合時に最大3回、25・50ms待って再実行し、毎回認可を再読する。配布のDevice availabilityとBrowser availabilityには同様の競合再試行があるが、旧helperの全呼出先での対応と最終失敗時の応答を要確認。
- 報告（未検証）: 10 | 保留 | 旧:src/shared/correlation-context.ts:128 | 配布:crates/awop-control-plane/src の correlation 検索 | 旧は限定されたcorrelationフィールドと識別子・秘密値・ローカルpathを検証する。配布側で同等のlog context検証とその呼出元を特定できておらず、関連処理の探索とフィールドごとの照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/shared/metrics/safe-metrics.ts:95 | 配布:crates/awop-control-plane/src の metric 検索 | 旧はmetric名・kind・許可label値を検証し、不正sampleやincrementを拒否する。配布側のmetric生成・公開経路とlabel制限を特定して比較する必要がある。
- 報告（未検証）: 12 | 保留 | 旧:src/shared/opaque-identifier.ts:5 | 配布:crates/awop-control-plane/src/config.rs:63 | 旧は長さ、空白・制御文字、path区切り、ASCII文字集合について3種類の判定を提供する。配布側にはcredential名の一部類似検証があるが、各旧呼出先での文字集合と長さの一致は未確認。
- 報告（未検証）: 13 | 保留 | 旧:src/shared/runtime-configuration.ts:21 | 配布:crates/awop-control-plane/src/config.rs:25、crates/awop-control-plane/src/main.rs:61 | APP_BASE_URLのHTTP(S) origin、credential・path等の検証と起動時の使用を確認した。旧が扱うCONTROL_SERVER_URLの利用先と配布側責務、空のquery・fragment等の境界値を照合する必要がある。
- 報告（未検証）: 14 | 旧試験・ライブラリ限定 | 旧:src/shared/state-machine-test-harness.ts:135 | 配布:crates/awop-control-plane/src、tests の候補探索 | 旧は状態遷移の受理・拒否、入力変更、例外、状態不一致を表形式で判定するtest harness。固定旧版のsrcとtestsを名前で検索した範囲では、このファイル自身以外の呼出を確認できなかった。製品runtime機能としての対応は確認していない。
- 報告（未検証）: 15 | 保留 | 旧:src/shared/structured-logging.ts:133 | 配布:crates/awop-control-plane/src/browser_audit.rs:264、crates/awop-control-plane/src の structured log・redact 検索 | 旧は秘密キーとローカルpathを伏せ、raw payload等や非scalarを拒否し、schema・correlationを検証してJSON化する。配布側のAudit上の伏字は見つかったが、構造化ログの生成・出力経路と失敗時に出力しない保証は未確認。

## Follow-up

- 残る分岐と各Rust候補の通常起動からDB mutationまでの呼出経路を、指定の固定コミットと読取範囲内で照合する。特に旧データ、失効、再試行後の失敗、stale結果、ログ出力拒否を確認する。
