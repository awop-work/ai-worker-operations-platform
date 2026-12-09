# review-g2-comment-http-legacy-gate-f9c1ecf 実行Summary

- Task: review-g2-comment-http-legacy-gate-f9c1ecf
- Worker: slot-1
- Attempt: b07226ce-579e-40cd-9cc4-2c10a80d8f72
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:49:11.906Z

## 実行結果

旧ゲートの全 assertion を v12 の Rust HTTP テストと照合した。成功時の永続化と認可の大部分は対応するが、CSRF 拒否後に保存されないことの直接的な検証が不足する。既存の実行結果は提供されておらず、Rust テストの通過は確認できていない。

## 変更Path

- なし

## 検証

- 固定旧ソース、v12 Rust テスト・実装、指定要件の読み取り: 旧ソース 26d9455、基準 tree ce546746cb9762a0b8bcbb5063664283bc2466f5、v12 HEAD 1486710a73a2f9a3a3a20bd8e385ff8f64adc385、要件 repository HEAD 1b4d7967a89e55a57ed8a07c58ef19822430d8a9 を確認。テストは実行していない。

## Findings

- 報告（未検証）: 旧 tests/integration/awop-09-14-C1/task-comment-api.test.ts の初回 GET は 200 と空配列を要求する。v12 crates/awop-control-plane/tests/browser_auth_http.rs:1707 は GET 200 と配列を確認するが、既存件数を基準にしており空配列は確認しない。requirements/09-interface-and-artifacts.md:69 は時系列閲覧を要求するが、特定 fixture の初期空状態は現行仕様の独立した要件ではない。
- 報告（未検証）: 旧 POST の 201、taskId、authorUserId、前後空白除去済み body は、v12 browser_auth_http.rs:1725-1753 の並行 POST、GET 後の完全 DTO 照合とフィールド検証に対応する。旧 POST の taskCommentId が文字列という assertion は Rust テストが直接検証していない。browser_comments.rs:119-145 は ID を検証して文字列として返すが、実行時の assertion の代替ではない。
- 報告（未検証）: 旧の再 GET 200、1 件、保存された body は、v12 browser_auth_http.rs:1739-1754 の基準件数から 2 件増加、POST DTO の再取得、本文と投稿者の照合に対応する。2 件の並行投稿と sequence も検証している。
- 報告（未検証）: 旧の投稿前後 lifecycle 等値に対して、v12 browser_auth_http.rs:1710-1721,1755 は Task と Request の全行、Task state history・Human Gate・conversation result の件数を比較する。ただし旧 fixture の lifecycle helper は指定された read scope 外のため、その比較対象すべてとの厳密な同値性は確認できない。件数比較は既存行の内容変更を検出しない。要件 69 行は Task 状態、Workflow、Human Gate 判断、Request Chat を投稿だけで変更しないことを要求する。
- 報告（未検証）: 旧の別 Project GET は 404 と TASK_COMMENT_NOT_FOUND の JSON、存在しない Task GET は 404 を要求する。v12 browser_auth_http.rs:1667-1684 はそれぞれの 404 を確認するが、エラー JSON は検証しない。browser_comments.rs:53-55 は旧コードに対応するエラーを定義する。要件 69 行は Project 外からの閲覧・投稿の拒否を要求するが、404 のエラー文字列そのものは同要件に明記されていない。
- 報告（未検証）: 旧の CSRF 無効 POST は 403、TASK_COMMENT_CSRF_REJECTED の JSON、および DB 件数が成功投稿の 1 件のままであることを要求する。v12 browser_auth_http.rs:1686-1696 は 403 を確認するが、拒否前の件数を取得しておらず、拒否後の基準件数からの増加だけを検証するため、拒否された本文が保存されないことは直接確認できない。エラー文字列は browser_comments.rs:55 に定義されるが、要件 69 行には固定文字列の指定がない。
- 報告（未検証）: v12 browser_auth_http.rs:1757-1790 は commit 時の失敗で 503 を返し、GET 結果と比較対象の workflow 状態を維持するケースを含む。ただしこれは CSRF 拒否の保存防止を証明しない。テスト全体は同ファイル 118 行で PostgreSQL fixture を必要とする ignored test であり、今回の調査では実行結果を確認していない。
- 報告（未検証）: 最小の追跡テスト案: CSRF 無効 POST の直前に対象コメント一覧または DB 件数を取得し、403 後に同じ値であることと拒否本文が存在しないことを確認する。成功 POST の taskCommentId が文字列かつ非空で、再 GET の同一 DTO に含まれることも既存ループ内で明示するのが小さい追加となる。
- 報告（未検証）: 未解決: 現行要件の workflow 不変条件を既存の検証済み atomic comment coverage がどこまで満たすかは、正確な過去のテスト結果が提示されておらず確認できない。Task state history、Human Gate 判断、Request Chat の既存行の変更まで保護する必要があるかは、当該結果と旧 lifecycle helper の許可された証拠を確認してから追加テストを決める。

## Follow-up

- 既存の検証済み atomic comment テストの正確な結果と対象ケース、および旧 taskCommentFixtureLifecycle の比較項目を提示するか、対象ファイルへの読み取り範囲を追加してください。
