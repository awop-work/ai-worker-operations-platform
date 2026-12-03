# migration-source-verdict-017 実行Summary

- Task: migration-source-verdict-017
- Worker: slot-1
- Attempt: bace7fdd-8113-4e5d-b503-69fa0e9c7227
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:50:05.989Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを読み取り専用で比較し、15ファイルすべてについて旧責務と配布側の候補を特定した。全分岐、失敗時の副作用、通常起動までの呼出しを照合しきれていないため、最終判定は保留とする。

## 変更Path

- なし

## 検証

- git cat-file、git ls-tree、git show、git grep（対象は契約記載の固定版と読取範囲）: 両SHAがcommitであることを確認し、ソースを比較した。テストや製品の実行は行っていない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/project-map-read-model-mapping.ts:202 | 配布:crates/awop-control-plane/src/map_read.rs:28 | 旧版は識別子、日時、状態、絶対パスなどを検証してMap投影を作る。Rustにも文字列検証と投影があり、browser_maps.rs:91から呼ばれる。旧版の全フィールド、絶対パス拒否、異常行での失敗動作の比較が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/project-map-read-model-reader.ts:101 | 配布:crates/awop-control-plane/src/browser_maps.rs:83 | 旧版はrestore generationを確認し、root・version・node・edge・evidenceを読んで投影する。Rustは同入口でrepository選択、version読取、投影を呼ぶ。世代不一致、過去versionからのevidence選択、読取の整合性について対応証拠が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/persistence/project-map-read-model-repository.ts:19 | 配布:crates/awop-control-plane/src/map_repository_view.rs:20 | 旧版はACTIVE repositoryの選択と、binding・commit・root・draftの一致による解析状態を返す。Rustのselectとprojectionはbrowser_maps.rs:83,100から呼ばれる。失効binding、旧形式binding、draftと進捗の各分岐の照合が必要。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/persistence/project-repository.ts:761 | 配布:crates/awop-control-plane/src/browser_project_create.rs:98 | 旧版はtransaction内でproject、管理者membership、map root、任意repositoryなどを作成し、所有権競合を変換する。Rustはproject、role、membership、root、auditをtransaction内に作り、http.rs:180でroute登録される。任意repository、DEMO、所有権競合と失敗時rollbackの全条件の比較が必要。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/persistence/provider-permission-repository.ts:892 | 配布:crates/awop-control-plane/src/project_deletion.rs:472、およびcrates/awop-control-plane/srcのprovider permission検索範囲 | 旧版はprojectとrunner ownerの権限の読取・許可・version付き失効を行い、auditを同一transactionに追加する。検索では削除対象やaudit参照を確認したが、許可・失効の実装と呼出元を特定できていない。配布側の全mutationと失敗時rollbackの追加探索が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/persistence/runner-cli-availability-repository.ts:175 | 配布:crates/awop-control-plane/src/runner_task_liveness.rs:445 | 旧版はavailabilityを保存し、30秒のheartbeat条件等で公開状態を投影する。Rustには保存SQLとrunner_cli_availability.rs:38の公開投影があり、browser_runner_settings.rs:220で使う。無効session・credential・復元世代と期限切れの全分岐を比較する必要がある。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/persistence/runner-registration.ts:233 | 配布:crates/awop-control-plane/src/runner_registration.rs:97 | 旧版はpairing、登録、credential発行、再認証を扱い、登録時はPAUSED runnerを作る。Rustにもコード発行、交換、runner作成とcredential発行がある。旧registerとregisterWithCredentialの両分岐、コード消費と発行失敗時のtransaction、通常起動からの全route接続を確認する必要がある。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/persistence/specification-intent-review-repository.ts:888 | 配布:crates/awop-control-plane/src/specification_intent_review_store.rs:130 | 旧版はreview保存時にproject・request・actor・digest・versionを検証しtransactionで保存する。Rustにもprepare、save、existing、check_currentがあり、request_specification_intent_question.rs:11が参照する。重複、identity conflict、stale、失敗時副作用と入口の接続を全て比較する必要がある。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/persistence/task-assignee-repository.ts:227 | 配布:crates/awop-control-plane/src/browser_assignment_change.rs、browser_assignment.rs:20 | 旧版は担当変更、自分への割当と受領、未開始受領の解除、競合判断の再検証、auditを扱う。拒否を返す前に例外でtransactionをrollbackする。Rustの担当変更候補は特定したが、これらの分岐とrollbackの同等性を確認する必要がある。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/persistence/task-checkpoint-receipt-repository.ts:303 | 配布:crates/awop-control-plane/src/runner_task_checkpoint_store.rs:64 | 旧版はstop結果、解放済lease、完了操作の順序を検証し、metadataとevidenceを保存・再読込する。既存値不一致はCONFLICT、証拠不足はUNCONFIRMED。Rustのrecordにもidentity、操作、worktreeの検証がありrunner_task_stop_results.rs:14が参照するが、競合時と保存後再読込の挙動および呼出元の副作用を比較する必要がある。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/persistence/task-decision-answer/notification.ts:49 | 配布:crates/awop-control-plane/src/runner_task_events.rs:196 | 旧版は旧形式markerを保存せず、typed通知はprotocol parseとimmutable binding照合に失敗すると拒否する。Rustも旧形式を通し、typed通知をparseしてowner・runner・session・binding・envelopeと照合する。旧版の任意client照合とRustの上流でのclient照合、拒否時のWAITING更新rollbackの証拠が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/persistence/task-decision-answer/repository.ts:213 | 配布:crates/awop-control-plane/src/runner_task_events.rs:232 | 旧版は通知の保存とnotification ID・operation ID・回答済みの読取を行い、既存行のidentity不一致を拒否する。RustはPENDING行を挿入後にidentityを照合し、runner_task_decision.rs:171で回答を扱う。旧読取APIの全分岐、重複・競合時および再開との対応を確認する必要がある。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/persistence/task-plan-repository-errors.ts:3 | 配布:crates/awop-control-plane/src/request_plan_read.rs、request_initial_plan_store.rs | 旧版は入力、scope、承認、stale version、競合、store unavailable等の発行済みエラーを識別する。Rustの読取・書込候補は確認したが、各エラーの呼出元での分類とHTTPへの変換を照合する証拠が必要。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/persistence/task-plan-repository-input.ts:266 | 配布:crates/awop-control-plane/src/request_initial_plan_graph.rs、request_initial_plan_store.rs:20 | 旧版は余分なキーやaccessorを拒否し、task・plan・read入力、scope、artifact等を解析する。Rustには初期plan graphの書込候補があるが、standalone task、plan読取、scopeおよびartifactの入力境界と各拒否分岐の対応を確認する必要がある。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/persistence/task-plan-repository-mapping.ts:329 | 配布:crates/awop-control-plane/src/request_plan_read.rs:112 | 旧版は保存済task・planを検証して投影し、scope digestも算出する。Rustのplan読取はscopeやartifact検証を持ち、browser_requests.rs:25に組み込まれる。旧データの各字段、異常行の失敗、digestとstandalone taskの読取を比較する必要がある。

## Follow-up

- 残る分岐のソース照合を続け、各候補の通常起動からDB mutationまでの呼出しと、拒否・競合時の副作用を確認する。
