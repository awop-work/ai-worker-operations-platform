# review-g2-critical-ci-project-membership-4bf524c 実行Summary

- Task: review-g2-critical-ci-project-membership-4bf524c
- Worker: slot-2
- Attempt: 2a3aed7c-9fe5-41d2-b147-542a93aad117
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:16:52.038Z

## 実行結果

固定GitコピーのHEADが指定された4bf524c5ffe7cbabf1740651a5e7f7500be38760であることを確認した。旧6ファイルとRust必須CIの全アサーションの対応付けは完了していないため、旧Critical DBゲートを置き換え可能とは判定できない。

## 変更Path

- なし

## 検証

- git -C [local path omitted] rev-parse HEAD: 指定されたHEADと一致。読み取り専用で確認。
- 静的なソース・CI照合: 一部完了。契約に従い、テスト再実行、DB接続、外部サービス接続は行っていない。

## Findings

- 報告（未検証）: CI選択の観測: 固定コピーの.github/workflows/ci.yml:309はbrowser_auth_httpのignoredテストを実行し、同ファイルの:314では別途Scope matrixを選択する。browser_auth_http.rs:114のsession_http_matches_cookie_csrf_and_persisted_transitionは:190、:198、:206、:210でコメント、招待、Project作成、招待受諾の各検査を呼ぶ。旧6ファイルもci.yml:418-431で旧Critical database gatesに残っている。CI定義の静的確認であり、実際のCI実行結果は確認していない。
- 報告（未検証）: repository-ownership.test.ts: 未確認。旧版:792-905は同一Canonical Identityの競合で成功1件・拒否1件、ACTIVE行1件、拒否Auditを確認し、:909-1020は無効化後の再登録と履歴を確認する。Rust側の対応する競合・Audit・移行・履歴アサーションおよびCI選択を十分に照合できていない。
- 報告（未検証）: task-comment-repository.test.ts: 試験不足の可能性。旧版:241は保存、順序、Project分離、rollback、Task workflow state不変を対象とする。Rustのbrowser_auth_http.rs:1591-1700は並行POSTを2件成功させ、連番、作者、本文、Project分離、脱退後のGET拒否を検証する。旧版のrollbackとTask状態不変に対応するRustの具体的アサーションは確認できていない。実装不具合と断定する証拠はない。
- 報告（未検証）: task-comment-api.test.ts: 部分的に対応。旧版:68のGET→POST→GETと認可を、Rust browser_auth_http.rs:1618-1696の認証なし・Project越境・CSRF・不正入力・保存後一覧・脱退後拒否に対応付けられる。旧テストのTask状態不変など残りの全アサーションとの対照は未完了。
- 報告（未検証）: awop-02-10-project-creation-production.test.ts: 主要な保存事実は対応。旧版:137-147のAdmin Membership、STANDARD設定の自動操作OFF、MapRoot、3 Role、2 Auditに対し、Rust browser_auth_http.rs:4712-4809はProject、設定、Role権限、Membership、MapRoot、AuditをDBから確認する。旧版のRepository件数ゼロと、失敗時の原子性を含む全項目の対応は未確認。
- 報告（未検証）: awop-invite-production-composition.test.ts: 部分的に対応。旧版:127-169はメール送信、確認コード、受諾、再送拒否、秘密値をAuditに含めないことを確認する。Rust browser_auth_http.rs:5906-6052は同時受諾、Code消費、MembershipとAuditの保存を確認する。旧版:172-256の配信失敗後のコード再発行、非Admin拒否、配信失敗Auditおよび秘密値非露出を、Rust必須CIの具体的アサーションに対応付けられていない。
- 報告（未検証）: acceptance-and-concurrency.test.ts: 部分的に対応。旧版:194-253の並行受諾はRust browser_auth_http.rs:5986-6052で成功1件、もう一方の拒否、Code・Invite状態、MembershipとAuditに対応する。旧版:89-193の発行者降格時の拒否とAudit失敗時のInvite・Code・Membership rollback、および:254以降の期限境界とProject越境の対応アサーションは未確認。requirements/13-decisions.md:37は受諾時の期限・取消し・再発行・発行者権限の検査と一回限りの参加を要求する。
- 報告（未検証）: 提案: 未確認項目について、まずcrates/awop-control-plane/tests/browser_auth_http.rsと関連Rustテストを旧テストの各アサーション単位で照合する。対応する必須CIのテストが存在しないことを確認した場合に限り、同テストファイルまたは関連する既存テストへ最小限のDBアサーションを追加する。現時点では変更対象ファイルや挙動差を確定できない。

## Follow-up

- 指定6ファイルの残る全アサーション、関連要件・正式Ticket、Rust側の対応テストとCI選択を引き続き照合する。
- 特にRepository所有権の競合・移行、コメントのrollback、招待の配信失敗・再発行、受諾時の発行者権限失効とAudit失敗rollbackについて証拠を補完する。
