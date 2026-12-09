# review-g2-rust-intake-manual-ci-group 実行Summary

- Task: review-g2-rust-intake-manual-ci-group
- Worker: slot-1
- Attempt: fbe70eb3-0a8c-43f2-9744-5b028b09cb35
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T17:31:45.559Z

## 実行結果

4ファイルの廃止は現時点では保留を推奨する。Rustの認証付きHTTP・実DB試験と重なる条件は確認できたが、全条件の対応と候補treeでの実行記録を確認できていない。特に質問の複数件処理・認可失効、CLI承認の競合、影響分析の保存と再接続、実Runnerを通す会話の対応が残る。

## 変更Path

- なし

## 検証

- 指定隔離コピーの静的照合: 試験・DB・外部サービスは実行していない。隔離コピーはGitリポジトリではなく、git rev-parse HEADで指定treeの同一性を確認できなかった。
- docs/migrations/rust/compatibility-matrix.md の既存記録確認: 同文書369行は別の配布版ソースのsession_http_matches_cookie_csrf_and_persisted_transitionのCI成功を記録し、377行は会話結果のロールバック・再送・再構成後の安全停止履歴を認証付きHTTPと専用PostgreSQLで確認したと記録する。候補treeそのものの成功記録とは確認できない。

## Findings

- 報告（未検証）: CI入口: 隔離コピーの .github/workflows/ci.yml:439 では request_intake_database_gate が手動実行専用で、474–477行の4ファイルを tests/fixtures/pr-integration-database.ts 経由で実行する。同fixture:63–65はPrisma migrate deployとNode試験を起動する。.github/actions/setup-request-intake-runner/action.yml は固定旧Runnerの取得・Nodeビルドと試験用runtimeの供給を行う。
- 報告（未検証）: request-intake-conversation.test.ts:193以降: Rust browser_auth_http.rs の session_http_matches_cookie_csrf_and_persisted_transition が check_request_conversation、check_conversation_current_draft、check_saved_request_impact 等を呼び、同ファイル4700行の check_conversation_rollback_and_stop は結果保存失敗と再送を扱う。web_conversation_preserves_one_operation_through_runner_reconnect（3820行）はUNSENTと再接続、cli_conversation_reads_the_saved_result_without_duplicate_writes（4162行）はCLI結果の保存・再送を扱う。CIは .github/workflows/ci.yml:350 で browser_auth_http のignored試験を実DBで実行する。これは部分的な重複であり、旧ファイルの多数の影響分析、旧版互換、競合、拒否条件の全代替を意味しない。
- 報告（未検証）: question-read.test.ts:104–150 はRunner結果から質問2件を保存し、Webで順序を保って読み、回答対象だけを解決し、所属・セッション・復元世代等の失効時に隠す。Rustの同試験ファイル4340行の check_request_conversation は保存済み質問の未回答・回答済み表示と別人の会話非表示を確認するが、確認した範囲では同じ2質問のRunner結果からの生成・片方ずつの解決と6種類の失効条件の全組合せは対応を確認できない。
- 報告（未検証）: project-analysis-setup.test.ts:22–190 はRepository登録の認可・CSRF、CLI可用性、解析開始の重複排除と権限失効を検証する。Rustの browser_auth_http.rs:6428 の check_device_repository_setup と initial_analysis_demo_http.rs の fixed_demo／synthetic_demo は関連する設定・初期解析経路だが、旧試験の各拒否・再開条件との一対一の対応は未確認。互換性マトリクス363–365行はRust合成初期解析と通常PRのCI成功を記録するが、旧設定試験の全条件の成功を証明しない。
- 報告（未検証）: cli-chat-intake.test.ts:50–338 はCLI受付の同時再送、セッション失効、immutable版の承認・拒否、保存失敗と同時実行を確認する。Rustの cli_conversation_reads_the_saved_result_without_duplicate_writes と session_http_matches_cookie_csrf_and_persisted_transition 内の check_request_approval は関連部分をカバーするが、旧CLI承認の競合・失効時の副作用なし・再送全条件を同じ境界で確認したとは判定できない。
- 報告（未検証）: 旧テスト専用の候補は固定TypeScript Runnerを取得する setup-request-intake-runner と、4ファイルをまとめてPrismaで起動する専用ジョブである。ただし固定Runnerのプロセス境界をRustの合成初期解析で置き換えたとは限らない。旧会話試験の retained Runner／provider ケースと現行Rust Runnerの会話往復の対応を確認してから撤去する必要がある。
- 報告（未検証）: 最小差分の候補は、新規ジョブを増やす前に既存 browser_auth_http 実DB試験へ、未対応と確認された質問の生成・選択的解決・失効、CLI承認の競合とロールバック、影響分析の保存・stale／再接続を絞って追加すること。そのうえで実Runner会話境界の既存記録または試験を照合し、4ファイルの代替が成立した後に手動ジョブと専用固定Runner actionを削除する。各fixtureやactionの他の参照先は今回の指定scope外であり、共用資産の削除可否は別途確認が必要。

## Follow-up

- 候補tree 5759994120fb3ebe227aac9cd988c6001313f9eb のコピー同一性を証明する既存記録、およびそのtreeに対応するRust実DB試験の実行記録を提示する。
- 残る旧テスト条件をアサーション単位で照合し、現行要件で維持不要な旧テスト専用条件と、Rustへ追加すべき条件を確定する。特に質問の失効行列、CLI承認競合、影響分析の書込み・再接続、実Runner会話を優先する。
