# web-dashboard-error-review-20261102 実行Summary

- Task: web-dashboard-error-review-20261102
- Worker: slot-2
- Attempt: 3c1e6b1a-e62b-4e2c-929d-ab76f5f0088e
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-02T08:11:29.118Z

## 実行結果

読み取り専用レビューを完了した。Dashboard エラーを直接 Error に置き換える場合、コードだけでなく既存のタグ判定、発生元の区別、固定された安全な表示文言を維持する必要がある。公開済みの型や factory を削除してよい根拠は確認できなかった。

## 変更Path

- なし

## 検証

- 指定された src、tests、requirements の静的調査: 完了。レビュー契約に従い、テストや実装は実行していない。

## Findings

- 報告（未検証）: 観測: src/app/project-dashboard/project-dashboard-api.ts:93 には INVALID_RESPONSE、UNAUTHENTICATED、PROJECT_SCOPE_MISMATCH、CSRF_TOKEN_MISSING、ACCESS_DENIED、REQUEST_INVALID、NOT_FOUND、CONFLICT、EVIDENCE_REQUIRED、TASK_COMMENT_ACCESS_DENIED、TASK_COMMENT_REQUEST_INVALID、TASK_COMMENT_NOT_FOUND、TASK_COMMENT_CSRF_REJECTED、TASK_COMMENT_UNAVAILABLE、UNAVAILABLE が定義されている。現在の factory は Error ではなく、凍結された {_tag, code} オブジェクトを返す。src/app/tagged-error.ts の guard は own data property のタグと文字列コードを検査し、getter を実行せず、未知の文字列コードも受け入れる。
- 報告（未検証）: 観測: 本番の直接利用先は src/app/project-entry/project-entry.tsx、src/app/project-switcher/ProjectSwitcher.tsx、src/app/project-dashboard/project-dashboard.tsx、src/app/task-comments/TaskComments.tsx。前二者は入力不正も factory で生成する。Project Entry は UNAUTHENTICATED でログインへ遷移する。src/app/project-dashboard/task-assignee-api.ts は共有 CSRF resolver を、src/app/human-gates/human-gates-api.ts は Dashboard parser を利用するため、これらから伝播する失敗も影響範囲に入る。
- 報告（未検証）: 観測: src/app/project-dashboard/project-dashboard-api.ts:265 の Integration Confirmation は Browser API エラーの status 400→REQUEST_INVALID、403→ACCESS_DENIED、404→NOT_FOUND、409→CONFLICT、422→EVIDENCE_REQUIRED、その他→UNAVAILABLE。Task Comment は 400→TASK_COMMENT_REQUEST_INVALID、403→TASK_COMMENT_ACCESS_DENIED、404→TASK_COMMENT_NOT_FOUND、その他→TASK_COMMENT_UNAVAILABLE。Project 作成は 400→REQUEST_INVALID、401→UNAUTHENTICATED、403→ACCESS_DENIED、その他→UNAVAILABLE。各 mapper は既存 Dashboard エラーを同一オブジェクトのまま返す。これらの mapper は Browser API エラーの code ではなく status を見ている。
- 報告（未検証）: 観測: 同ファイル:1254 の Project 一覧は Browser API の REQUEST_FAILED かつ 401/403 のみ UNAUTHENTICATED に変換し、それ以外は元のエラーを再送出する。Dashboard と Task の取得も transport エラーを直接伝播する。Browser API エラーは src/browser/api-client.ts:12 の WeakSet で発生元を識別するため、任意の Error の status や message を信頼して同じ分類にする変更は挙動を変える。
- 報告（未検証）: 観測: CSRF resolver は cookie の不在、不正形式、重複、読み取り失敗を CSRF_TOKEN_MISSING に統一する。parser は不正な応答と Project/Task 範囲の不一致を区別し、後者では表示や操作を停止する。requirements/02-project-access.md:36,115 は Project 間のデータ分離とサーバー側認可を要求する。Task Comment の TASK_COMMENT_CSRF_REJECTED は型と表示に存在するが、今回確認した mapper は生成せず、403 は ACCESS_DENIED にする。
- 報告（未検証）: 提案: 直接 Error を導入するなら、既存 factory・型・guard の利用可能性、_tag と code、guard の受理範囲、既存エラーの同一性による pass-through、各 status 対応を維持する。単純な new Error(code) や instanceof Error のみによる guard は既存の tagged object と互換ではない。Error 化自体は prototype、message、stack、列挙や凍結の観測可能な性質を変えるため、完全な挙動同一性は前提にできない。
- 報告（未検証）: 提案: UI は src/app/project-entry/project-entry.tsx:89、src/app/task-comments/TaskComments.tsx:89、src/app/project-dashboard/project-dashboard.tsx:1444 などでコード別の固定文言を選び、未知のエラーには一般的な文言を使う。Error.message、サーバー本文、cookie 値をそのまま表示しないこと。発生元判定と安全な表示文言の区別は維持が必要。
- 報告（未検証）: テスト: tests/project-dashboard/api.test.ts:257,430,460 は不正応答、CSRF 不在時の POST 阻止、一覧の 401/403 を検証する。tests/task-comments/api.test.ts:90 は範囲不一致、空入力、利用不能を検証する。tests/project-dashboard/project-entry.render.integration.test.ts:75、tests/project-dashboard/render.integration.test.tsx:1257、tests/task-comments/interaction.integration.test.ts、tests/project-switcher/render.integration.test.ts は表示・復帰を扱い、tests/manual-integration-confirmation/api.test.ts も関連する。確認した範囲では、全 status 対応、偽装された発生元、guard の getter・未知コード互換、Error の message 非表示を網羅する証拠はないため、変更時はそれらの回帰検証が必要。

## Follow-up

- なし
