# review-project-auth-operations-dec03 実行Summary

- Task: review-project-auth-operations-dec03
- Worker: slot-2
- Attempt: ca1d5d86-1b46-4c57-888c-cdd34099cd1d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T17:02:44.821Z

## 実行結果

固定コミットの通常画面の操作別認可と端末所有者の TASK_EXECUTE 認可を分けて照合した。指定範囲で読める実装と既存比較から公開 API 上の差は確定できない。端末設定に対応する Rust 実関数の直接確認と、所有者認可そのものを実行する旧テストの照合は、指定された読み取り範囲内では完了していない。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の指定対象、および parity 資料の読み取り: 実施。新規実験・テスト実行は行っていない。Git は一時キャッシュ作成の警告を出したが、対象の内容は取得できた。

## Findings

- 報告（未検証）: 観測・通常画面: 旧 project-authorization.ts:404-496 の createProjectAuthorization は、セッションの正本との一致、有効期限、Restore Generation、所属と要求された操作の権限行を確認し、保存済み enabled ではなく固定表で許可を決める。project-scope-browser.ts:334-341 と role-permission-mutation.ts:708 が実際の生成元。Rust の browser_roles.rs:95-124 の authorize はセッション・世代・所属・権限行を結合し、操作別の固定表を適用する。roles の read は同ファイル:159-183、招待は browser_invites.rs:129-147、役割変更は browser_role_mutations.rs:150,177 から実際に呼ぶ。
- 報告（未検証）: 旧テストとの照合・通常画面: tests/unit/project-authorization.test.ts:239-296 は同じ利用者でも Project ごとに役割を解決し、VIEWER の PROJECT_SETTINGS_MANAGE は DENIED、TASK_VIEW は ALLOWED と期待する。Rust の browser_roles.rs:82-90 の表もこの組合せを区別する。同テスト:311-360 は偽装ユーザー、期限切れ、世代不一致を所属検索前に拒否する期待であり、Rust の authorize は SQL 条件で同じ属性・期限・世代を検査する。ただし実行順序や合成オブジェクトの性質まで公開 API で同じとは確認していない。
- 報告（未検証）: 観測・端末所有者: 旧 project-authorization.ts:511-529 の authorizeDeviceOwnerTaskExecute はブラウザーセッションを受け取らず、所有者の有効な所属と TASK_EXECUTE 権限行を確認して固定表で判定する。runner-repository-setup.ts:63-111 は端末資格情報から所有者を得て、CATALOG の絞り込み、TASK_READ_CONTEXT、およびリポジトリー設定で呼ぶ。runner-availability.ts:90-108 は setup scope の検査に呼び、拒否時は 403 とする。
- 報告（未検証）: Rust の browser_baseline_analysis_start.rs:21-72 の store は初期解析開始時に Runner の役割に対する TASK_EXECUTE 固定表と権限行を確認するが、端末設定 API の対応関数と同一視できない。既存の source-decisions-map-and-cleanup.tsv:6 は端末設定の Rust 側として runner_repository_setup.rs:28-105,117-259 と runner_repository_setup_read.rs:10-66 を挙げ、要求69件の受否一致、DB失敗分類に差、実DB競合は未試験と記録する。これらの Rust ファイルは指定 read_scope 外なので、その実関数名や所有者チェックの実装は直接確認していない。
- 報告（未検証）: 旧テストとの照合・関連する Runner 経路: tests/unit/awop-08-04-initial-analysis-runner-binding.test.ts:386-393 は Runner A の認可結果で Runner B を指定した場合に DENIED、委譲なしを期待する。同:442-459 は Project 認可に操作を渡し、読み取り専用 capability で開始することを期待する。ただし両認可はスタブであり、authorizeDeviceOwnerTaskExecute 自体の所有者・権限行の検証を実行する証拠ではない。
- 報告（未検証）: 既存比較と限界: role-and-device-contracts.md は3役割×9操作の固定表の一致と旧独立検証関数との差を記録する。project-role-input-boundaries.tsv:2-7 は不正な operationKey クエリで両版 400 と記録する。これは比較済み入力の結果であり、偽装セッション属性、欠落・不正な権限行、端末所有者の失効や競合を含む全入力の公開 API 等価性を保証しない。

## Follow-up

- 端末設定について Rust の実呼出関数と旧の直接的な所有者認可テストを確定するには、runner_repository_setup.rs、runner_repository_setup_read.rs、対応する旧テストを読み取り範囲に追加する。必要に応じて所有者の所属失効、権限行欠落、enabled の旧値を公開 API で比較する。
