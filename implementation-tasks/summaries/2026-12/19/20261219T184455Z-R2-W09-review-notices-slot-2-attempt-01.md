# R2-W09-review-notices 実行Summary

- Task: R2-W09-review-notices
- Worker: slot-2
- Attempt: e6342ffa-cddd-42b8-a745-04cad6d89c5a
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-19T18:44:55.870Z

## 実行結果

指定範囲の統合差分と未追跡ファイルを静的にレビューしました。報告の競合時の誤表示、正当なプロジェクト名による報告の拒否、再参加時の通知作成条件の不一致を確認しました。報告の重複防止、通常・管理ホストの分離、コードグラフの選択処理には、今回の差分に起因する追加の問題を確認できませんでした。

## 変更Path

- なし

## 検証

- git rev-parse、git diff --name-status、git ls-files --others --exclude-standard（指定範囲のみ）: phase-2/r2-w09 の Web 55f6be3、Control Plane 8758184、Ops 42d6c0a、Spec 62b33e5b の作業差分と未追跡ファイル、Protocol 40ec9cd5 を確認しました。Runner と Workflow は宣言された読取範囲に含まれないため参照していません。
- rg、nl、sed による要件・実装・試験コードの照合: AWOP-17-19-C3、C17、C19、C20、AWOP-17-21-C3 と関連要件を照合しました。Web の通知取得から Protocol の両言語の検証、Caddy、Control Plane の認可・報告・収集・永続化まで追跡しました。
- 既存試験コードの静的確認: tests/console-navigation/notifications.interaction.test.tsx、tests/project-maps/interaction.integration.test.ts、feedback_reports/database.rs、feedback_reports/projection.rs、conformance/v1/feedback.json、tools/awop-ops/tests/admin_hosts.rs を確認しました。契約に従い試験、ビルド、DB操作、外部接続は実施していません。実機のスクロール位置、性能測定値、本番TLS・DNSは独立検証していません。

## Findings

- 報告（未検証）: 【中・報告競合】control-plane/crates/awop-control-plane/src/feedback_reports.rs:149-158 は、報告済みの提案に対するプレビュー取得を404にします。管理者Aが確認画面を開いた後、管理者Bが同じ提案を先に報告すると、Aの確定操作は web/src/app/improvement-proposals/api.ts:218 の再プレビューで404になり、同ファイル:91-93 が閲覧権限エラーに変換します。use-feedback.ts:86-99 の競合時再取得には入らず、use-proposals.ts:121-125 が表示データを消します。Aは在籍中でも収集待ち・受付済みを確認できず、権限を失ったと誤認します。requirements/16-awop-feedback.md §24.2 と公開規則 spec/rules/browser-work.md:180-189 に沿い、権限確認済みの状態競合を区別して最新状態を再取得してください。
- 報告（未検証）: 【中・報告不能】control-plane/crates/awop-control-plane/src/feedback_reports/projection.rs:9-25,38-51 は本文とプロジェクト名の全項目に同じコード検出規則を適用します。例えば browser_project_create.rs:36-40 で許容される「AWOP（検証用）」は正規化後に関数呼び出しの正規表現へ一致し、本文が安全でもプレビューが400になります。web/src/app/improvement-proposals/api.ts:94 は入力確認を促しますが、Feedback.tsx の編集対象にプロジェクト名はありません。requirements/16-awop-feedback.md §24.1 が求める正式名称の確認と本文訂正を両立できるよう、名称と本文の検査を区別し、禁止情報の検出を維持したまま通常の名称を許容してください。
- 報告（未検証）: 【低・在籍判定の不一致】control-plane/crates/awop-control-plane/src/feedback_reports/collection.rs:93-104 は収集時の ACTIVE と left_at だけで通知を保存します。一方、feedback_reports.rs:84-93 は報告日時と受付日時が現在の joined_at 以降であることも要求します。報告後に退会し、収集前に再参加した状態では、本人にも返らない通知行が作られます。feedback_reports/database.rs:571-592 は再参加後の非表示を確認していますが、収集時の通知行の有無は確認していません。requirements/16-awop-feedback.md §24.2 の継続在籍条件を作成時にも適用してください。現状の一覧で過去の通知が漏れる事実は確認していません。
- 報告（未検証）: 【確認済み・重複防止と所有境界】control-plane/prisma/migrations/20261221030000_feedback_reports/migration.sql:3-54 の提案単位の一意制約と本文版への外部キー、feedback_reports.rs:259-363 の再認可と操作ID照合、feedback_reports/collection.rs:51-120 の書込可能状態確認と条件付き更新により、取消しと収集が同じ報告を競合対象にします。受付、問い合わせ、通知、監査は同一トランザクションです。database.rs:309-484,641以降には再送、訂正、降格、削除保留、失敗時のロールバック、競合の試験があります。
- 報告（未検証）: 【確認済み・通知とホスト分離】web/src/app/improvement-proposals/Notifications.tsx:13-58 と api.ts:112-134 は取得前後の本人照合、所属再取得、遅延応答の破棄を行います。protocol/browser-api/feedback.ts:67-84 と crates/awop-protocol/src/rules/browser/feedback.rs:89-117 の順序・重複検査はサーバーの並び順と一致します。ops/deployment/production/Caddyfile:41-110 は通常用の報告・通知と管理用APIを分離し、バックアップ通知のみ通常側の例外としています。control-plane/crates/awop-control-plane/src/admin_auth.rs:185-223,269-337 にもホスト、専用セッション、Origin、CSRFの検査があります。問い合わせ閲覧と削除時処理は implementation-tasks/EXECUTION_ORDER.md の後続C4に分離されています。
- 報告（未検証）: 【確認済み・コードグラフ】web/src/app/project-maps/code-graph.tsx:8-128 は配置と関係一覧を再利用し、選択時は identityKey で直接の入出力を判定します。関係種別の切替時は選択を解除し、未解決参照は件数として分離しています。project-maps.tsx:320-391 は選択版と取得結果を照合します。tests/project-maps/interaction.integration.test.ts:1169-1369 で版切替、交差する矢印、同名関数、選択解除、追加通信の有無を確認できます。新たな循環依存や不要な機能分岐は確認できませんでした。

## Follow-up

- 管理者2人が同じ提案を確認し、一方が先に報告した場合に、もう一方が権限エラーを表示せず最新の報告状態へ復帰する試験を追加してください。
- 括弧付きの通常のプロジェクト名と、コード・パスなど共有禁止情報を含む入力の両方で、報告前検査を確認してください。
- 報告、退会、再参加、収集の順で、受付は1件、通知は0件、本人の一覧は空になることを専用DBで確認してください。
