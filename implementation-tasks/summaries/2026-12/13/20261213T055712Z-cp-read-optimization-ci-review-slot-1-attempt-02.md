# cp-read-optimization-ci-review 実行Summary

- Task: cp-read-optimization-ci-review
- Worker: slot-1
- Attempt: 1a22a9d3-8f37-44d3-9c60-40d8d7bfbebf
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-13T05:57:12.788Z

## 実行結果

Runner準備時刻の保存と判定に異なる時計を使う既存不具合を1件確認した。Coordinatorの隔離DB実験と実装は整合し、初期解析claimとWeb会話再送の双方に実害がある。PR #199でこの判定経路は変更されていない。初回CIの失敗原因が時計差だったかは未確定。認可と30秒制限を維持し、準備時刻の取得をDB側に統一する修正を推奨する。

## 変更Path

- なし

## 検証

- git diff --stat 82266bea..b13a90d: 成功。19ファイル、961行追加、158行削除。対象ブランチのHEADはb13a90d。
- git diff --exit-code 82266bea..b13a90d -- crates/awop-control-plane/src/{runner_availability_device,runner_initial_analysis_claim,runner_request_preparation,conversation_target,request_conversation_write,runner_session}.rs crates/awop-control-plane/tests/browser_auth/{conversation,task_plan}.rs vendor/project-access vendor/workflow/awop-workflow/src/request_conversation vendor/repository-map/awop-repository-map/src/runner_analysis prisma/migrations .github/workflows/ci.yml: 終了コード0。準備保存、適格性判定、両失敗箇所、関連ライブラリの実装、Migration、CI定義に差分なし。
- 指定範囲の要件・差分・SQL・HTTP経路の静的照合: 実施。DB接続、ビルド、テスト実行、外部接続、ファイル変更は行っていない。実験結果とCI実行記録はCoordinator提供の情報を使用した。

## Findings

- 報告（未検証）: [P2・既存不具合・修正推奨] crates/awop-control-plane/src/runner_availability_device.rs:163-212 はアプリの Utc::now() で接続を確認し、その値を準備時刻として保存する。vendor/project-access/awop-project-access/src/bindings/repository.rs:406-431,461-491 は保存時刻をDBの statement_timestamp() 以下かつ過去30秒以内に限定する。アプリが先行すると、準備成功をコミットした直後でも有効なRunnerを誤拒否する。prisma/migrations/20261206010000_runner_request_preparation/migration.sql:7 の TIMESTAMPTZ(3) への丸めでも、短時間の未来値が生じ得る。CoordinatorのPG16実験では有効な権限・世代・版、現在セッション1つ、新鮮なheartbeatを固定し、アプリ10ms先行・2ms後の参照で双方0件、時計差ゼロとDB時刻のミリ秒切捨てで双方1件。100ms先行では実際の接続確認成功・UPDATE 1件後も双方0件となり、切捨て値で双方1件に復帰した。期限切れ、権限版不一致、未来・古いheartbeatの拒否も確認されている。実験はROLLBACK済み。
- 報告（未検証）: [影響の確認・初期解析] crates/awop-control-plane/tests/browser_auth/task_plan.rs:722-754 の準備前503は期待どおり。最初の不一致は準備200直後の753行で、期待200・EMPTYに対し503。src/runner_initial_analysis_claim.rs:48-79 はPAUSED時にセッションと資格情報を指定し、適格な許可が0件なら候補検索前に503を返す。委任はPENDINGであり、vendor/repository-map/awop-repository-map/src/runner_analysis/claim.rs:124-134 はACCEPTEDだけを選ぶため、準備が有効ならEMPTYが妥当。requirements/08-maps.md:133-139 の初期解析開始を妨げ得る。
- 報告（未検証）: [影響の確認・会話再送] crates/awop-control-plane/tests/browser_auth/conversation.rs:142-169 はオフライン時のUNSENTを想定し、接続・設定・準備成功後の同一メッセージ再送で168行のPENDINGがUNSENTとなった。src/conversation_target.rs:7-14,41-74 は現在セッションIDを指定し、資格情報IDだけを省略する。両経路はsrc/runner_request_preparation.rs:21-35を共有する。src/request_conversation_write.rs:84-111,136-145 と vendor/workflow/awop-workflow/src/request_conversation/write.rs:399-454,499-504 により、メッセージは保存済みでも適格なセッションがなければ実行要求を追加せずUNSENTを維持する。再送で回復可能だが、その時点では処理が始まらない。requirements/03-request-contract.md:96-98 の再送要件に影響する。
- 報告（未検証）: [帰属と未確認事項] PR差分の中心はbrowser_requests.rs、browser_dashboard.rs、browser_dashboard_conflict.rsおよびWorkflowの契約・承認読取。Cargo.lockではProject Accessの版は不変。Protocolはc0fc610から9d71a27へ変わったが、Rustソース差分なしとの情報はCoordinator提供。CI定義 .github/workflows/ci.yml:239-257,350-356 は直列実行で、会話試験はfinalizer_ci.sql適用済みの別DBを使用する。追加のdashboard試験は会話失敗の試験ではない。提供記録ではCI run 49068839146が6成功・2失敗・1除外、b13a90dのPG16・81 Migrationで両該当試験が隔離実行時に成功した。今回の差分による直接の回帰を示す証拠はない。CI時の時計差、実際の経過時間、適格性判定の脱落条件は記録がなく、503には実行受付やDBエラーなど別経路もあるため、初回CIへの原因帰属は確定できない。

## Follow-up

- 最小修正として、runner_availability_device.rsの準備用セッション確認SQLでDBのstatement_timestamp()を基準にheartbeatを検査し、同じ時刻のdate_trunc('milliseconds', statement_timestamp())を取得して既存のrecord_preparationへ渡す。単純なtimestamptz(3)キャストは切上げ得るため避ける。資格情報、所有者、許可・版、世代、単一セッション、cleanup、未来値拒否と30秒制限は維持する。requirements/05-local-runner.md:58-64,98-100、decisions/0009-control-plane-crate-ownership.mdに沿い、vendorの直接編集や待機時間追加は不要。
- 修正確認では同一の有効行で準備直後のclaimが200・EMPTY、同一メッセージ再送がPENDINGかつ会話1件・実行要求1件になることを確認する。未来値、期限切れ、版不一致、無効なheartbeatは拒否を維持する。再発時は準備時刻とDB判定時刻の差、heartbeat経過時間、適格件数、実行受付の成否を秘密値なしで記録し、時刻差と他の拒否経路を切り分ける。
