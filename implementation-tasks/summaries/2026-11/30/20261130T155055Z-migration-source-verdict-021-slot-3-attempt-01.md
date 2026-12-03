# migration-source-verdict-021 実行Summary

- Task: migration-source-verdict-021
- Worker: slot-3
- Attempt: b5e7330f-1f12-4a74-91ad-4741f11f4281
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:50:55.766Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較した。確認コードの空本文・resend 分岐の欠落を確認した。招待、メンバー、Runner Binding の主要処理と通常起動への接続は確認したが、全失敗分岐と旧データの互換性を照合し切れていないため、該当箇所は保留とする。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6; git show / git grep: 指定された両固定版を確認し、対象ソースを静的に比較した。テストや製品コードは実行していない。

## Findings

- 報告（未検証）: 1 | 一部欠落 | 旧:src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91 | 配布:crates/awop-control-plane/src/browser_invites.rs:225、crates/awop-control-plane/src/invite_issue.rs:126 | 旧は空本文と {"resend":true} を受け付けるが、配布は JSON 必須で reissue のみを受け付ける。CSRF・認証・招待検証、コード発行・メール送信は実装され、発行のコミット後に配送されるため配送失敗時もコードは残る。その他の失敗副作用は未照合。
- 報告（未検証）: 2 | 一部欠落 | 旧:src/app/api/invites/[token]/confirmation-code/route.ts:1 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | POST の公開入口は通常の Browser router に接続されるが、空本文と resend の欠落は番号1のとおり。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/invites/[token]/decline/route-implementation.ts:72 | 配布:crates/awop-control-plane/src/browser_invites.rs:383 | CSRF・認証・token hash、バージョン付き PENDING 更新と監査の同一トランザクションは確認。旧の競合・入力不正を含む全失敗分岐と監査副作用の一致には lifecycle と DB 制約の追加照合が必要。
- 報告（未検証）: 4 | 対応確認 | 旧:src/app/api/invites/[token]/decline/route.ts:1 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | POST の公開入口が decline handler に接続される。処理内容の未確定部分は番号3。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/invites/[token]/route-implementation.ts:96 | 配布:crates/awop-control-plane/src/browser_invites.rs:441 | token hash で読み、未期限の PENDING の status と expiresAt のみ返す処理を確認。旧データの検証条件と異常値の応答を完全に比較するには旧 serializer と永続データ条件の追加照合が必要。
- 報告（未検証）: 6 | 対応確認 | 旧:src/app/api/invites/[token]/route.ts:1 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | GET の公開入口が token 読取 handler に接続される。処理内容の未確定部分は番号5。
- 報告（未検証）: 7 | 保留 | 旧:src/app/api/projects/[projectId]/invites/[inviteId]/route-implementation.ts:125 | 配布:crates/awop-control-plane/src/browser_invites.rs:280、:309 | 管理者による GET と CSRF・expectedVersion 付き DELETE、更新と監査のコミットを確認。旧 lifecycle の競合、期限切れ、異常レコード各分岐との完全一致は追加照合が必要。
- 報告（未検証）: 8 | 対応確認 | 旧:src/app/api/projects/[projectId]/invites/[inviteId]/route.ts:1 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | GET と DELETE の公開入口が read と revoke に接続される。処理内容の未確定部分は番号7。
- 報告（未検証）: 9 | 保留 | 旧:src/app/api/projects/[projectId]/invites/route-implementation.ts:230 | 配布:crates/awop-control-plane/src/browser_invites.rs:190、:258、crates/awop-control-plane/src/invite_issue.rs:34 | 管理者による発行・再発行・一覧、既存招待の失効または期限切れ化、監査を確認。旧と配布はいずれも発行のコミット後にメールを送るため、配送失敗でも招待が残り得る。重複、競合、配送失敗時の監査の全分岐には追加照合が必要。
- 報告（未検証）: 10 | 保留 | 旧:src/app/api/projects/[projectId]/invites/route-input.ts:85 | 配布:crates/awop-control-plane/src/browser_invites.rs:91、:299、:376、crates/awop-control-plane/src/invite_issue.rs:18 | ロール・メール・token・version・発行本文などの検証は配布側に分散している。全入力境界、旧データと安全整数の各差を確認するには各 parser と利用元の逐次照合が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/app/api/projects/[projectId]/invites/route-serialization.ts:54 | 配布:crates/awop-control-plane/src/browser_invites.rs:72、:168 | no-store、エラー応答、招待の公開フィールドと version の射影を確認。旧の異常値、日付、全エラー分類との一致には各呼出元の追加照合が必要。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/projects/[projectId]/invites/route.ts:1 | 配布:crates/awop-control-plane/src/browser_invites.rs:39、crates/awop-control-plane/src/http.rs:173 | GET と POST の公開入口は通常の Browser router に接続される。実処理と失敗副作用の完全な判定は番号9の追加照合が必要。
- 報告（未検証）: 13 | 保留 | 旧:src/app/api/projects/[projectId]/members/route-implementation.ts:490 | 配布:crates/awop-control-plane/src/browser_members.rs:83、crates/awop-control-plane/src/browser_member_removal.rs:191、:481 | 管理者一覧、削除確認 snapshot、DELETE の入口と、削除時の membership 更新・タスク停止・Runner Binding 失効を確認。最後の管理者、競合、監査、失敗時 rollback の全分岐の一致には旧削除実装と配布 transaction の追加照合が必要。
- 報告（未検証）: 14 | 対応確認 | 旧:src/app/api/projects/[projectId]/members/route.ts:1 | 配布:crates/awop-control-plane/src/browser_members.rs:26、crates/awop-control-plane/src/http.rs:176 | GET と DELETE の公開入口が members と removal handler に接続される。処理内容の未確定部分は番号13。
- 報告（未検証）: 15 | 保留 | 旧:src/app/api/projects/[projectId]/repository-runner-bindings/route-implementation.ts:420 | 配布:crates/awop-control-plane/src/browser_runner_bindings.rs:24、:235、:280、crates/awop-control-plane/src/http.rs:178 | TASK_EXECUTE 認可付き GET、CSRF・所有者・状態・expectedVersion を伴う AUTHORIZE／REVOKE の入口と DB 更新を確認。監査、競合時の副作用、および旧 repository 実装と既存データの全条件の一致には追加照合が必要。

## Follow-up

- 保留箇所について、旧 lifecycle／repository と配布側の transaction、DB 制約、旧データに対する検証条件を固定 SHA で続けて照合する。
