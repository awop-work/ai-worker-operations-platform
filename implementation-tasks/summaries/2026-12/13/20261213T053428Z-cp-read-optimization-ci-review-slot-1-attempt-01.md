# cp-read-optimization-ci-review 実行Summary

- Task: cp-read-optimization-ci-review
- Worker: slot-1
- Attempt: 83195274-7d2d-4104-bcaa-9a370d7800cf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-13T05:34:28.605Z

## 実行結果

PR #199 の変更がDBテスト2件の失敗を直接引き起こした証拠は確認できませんでした。両方を説明できる既存の問題として、Runnerの準備時刻をアプリ側で記録し、PostgreSQL側の時計で判定する処理があります。CI実行時の時刻差と不成立になった判定条件が記録されていないため、原因の確定とPRの影響の完全な除外には至っていません。

## 変更Path

- なし

## 検証

- git diff --stat 82266bea..b13a90d: 成功。19ファイル、961行追加、158行削除。対象ブランチのHEADはb13a90d。
- git diff 82266bea..b13a90d: 指定範囲の実装、テスト、依存版を静的に照合。準備記録、適格性判定、初期解析claim、会話再送、DB Migration、CI設定に直接の変更なし。
- 提供されたCI run 49068839146とローカル実行記録の照合: CIはbrowser_auth_httpで成功6件、失敗2件、除外1件。ローカルはPG16、Migration 81件でsessionとdashboardが成功。conversationの分離fixtureは未実行。今回のレビューではテスト、ビルド、DB接続、外部接続を行っていない。

## Findings

- 報告（未検証）: 【確定・初期解析】crates/awop-control-plane/tests/browser_auth/task_plan.rs:722-765では、PAUSEDで準備前の503を確認後、heartbeatを更新し、RECONCILE_PREPARATIONが200になっています。最初の不一致は753行目のclaimで期待200に対して503です。解析委任はまだPENDINGであり、vendor/repository-map/awop-repository-map/src/runner_analysis/claim.rs:130-155ではACCEPTEDだけを選ぶため、準備が有効ならEMPTYが期待されます。
- 報告（未検証）: 【確定・会話】crates/awop-control-plane/tests/browser_auth/conversation.rs:142-169では、Offline時のUNSENTと保存件数(1,0,0)、接続、初期設定、準備の成功を確認しています。同じキーで再送した応答は201でメッセージIDも一致し、168行目で期待PENDINGに対してUNSENTです。直後の件数検査と再接続後の引継ぎ・重複結果検査には到達していません。
- 報告（未検証）: 【共通経路】crates/awop-control-plane/src/runner_request_preparation.rs:21-35でcleanupと準備済み権限を再検査します。runner_initial_analysis_claim.rs:44-79では適格な権限が空なら503です。conversation_target.rs:56-84では対象Projectの権限がなければSessionを返さず、vendor/workflow/awop-workflow/src/request_conversation/write.rs:399-454では実行要求を追加せずUNSENTを維持します。両症状が同じ条件で発生し得ます。ただしclaimのDBエラーや受付停止、会話側の実行許可・Session選択失敗でも同様の結果になり得ます。
- 報告（未検証）: 【実害のある既存リスク・原因未確定】crates/awop-control-plane/src/runner_availability_device.rs:163-213はUtc::now()を保存してコミットします。vendor/project-access/awop-project-access/src/bindings/repository.rs:406-431,461-491はPostgreSQLのstatement_timestamp()を基準にheartbeatと準備時刻の過去30秒以内かつ未来でないことを要求します。アプリの時計がDBより進み、次の判定時点でも保存時刻がDBの現在時刻を上回ると、準備成功直後に権限が無効扱いになります。30秒を超える遅延でも失効します。prisma/migrations/20261206010000_runner_request_preparation/migration.sql:7の記録精度はミリ秒です。CIでの時刻差、丸めの影響、経過時間は未確認です。
- 報告（未検証）: 【回復要件】requirements/03-request-contract.md:96-98とrequirements/08-maps.md:133-139は未送信メッセージの再送と初期解析の重複防止を要求します。crates/awop-control-plane/src/request_conversation_write.rs:66-111,143-150ではメッセージ保存と実行要求の回復を別々にコミットします。準備無効時に保存済みメッセージを保持できる構造ですが、今回のCI結果から再送回復、再接続後の引継ぎ、重複防止の成功までは保証できません。
- 報告（未検証）: 【環境・順序】.github/workflows/ci.yml:45,205-256,350-356と.github/actions/setup-database-integration/action.yml:16-18,59ではmacOSの自己管理RunnerとDocker上のPostgreSQL 16を使い、対象試験を1スレッドで実行します。sessionと追加dashboardは同じDBですが、conversationはfinalizer_ci.sql適用後の別DBです。tests/browser_auth_http.rs:225-230,1655-1663,2485-2486では追加のRequest検査と後片付けが初期解析準備より前に完了します。追加fixtureの直接的な行汚染では両件を説明できず、実際の実行順と負荷の影響は未確認です。
- 報告（未検証）: 【差分・依存版】Cargo.lock、Cargo.toml、.cargo/config.tomlとvendor差分を照合しました。Project Accessは4c89fd2で不変、Repository Mapは90742d2へ更新されRustソース差分なし、Workflowは4b3f1ceへ更新され変更は承認・契約の読み取りとテストです。Protocolはc0fc610から9d71a27への更新で、Rustソース差分なしという点は提供記録に基づきます。crates/awop-control-plane/src/browser_requests.rs:613-625では一覧GETと会話POSTの入口が分かれており、今回の読み取り最適化から共通の準備判定へ直接影響する変更は確認できませんでした。

## Follow-up

- 最小再現条件は、PAUSED、受領有効、設定済み、有効な現在世代のSessionが1件、健全なBindingと実行許可、更新直後のheartbeat、準備成功です。初期解析は委任PENDINGで直ちにclaimし、会話はOfflineで保存した本人メッセージを同じキーで再送します。後者はCIと同じfinalizer_ci.sql由来の隔離DBで確認してください。
- 切り分けでは準備保存時と適格性SELECT時に、DB基準の準備時刻差・heartbeat経過時間、cleanup可否、各Version一致、Session件数、対象権限件数、受付可否、SQLSTATEだけを確認してください。未来時刻による拒否と期限切れ、権限不一致、DBエラーを区別できます。
- 同一の隔離環境で82266beaとb13a90dを比較し、両テストの単独実行とCI順の実行で差を確認してください。時計差が原因と確認できた場合は、準備時刻の記録と判定をDB時刻に統一する案を検討してください。30秒の期限、未来時刻拒否、認可検査、期待値は維持してください。
