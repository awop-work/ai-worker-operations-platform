# test-case-audit2-cp-public-audit-email-comments-and-identity-2-small-2 実行Summary

- Task: test-case-audit2-cp-public-audit-email-comments-and-identity-2-small-2
- Worker: slot-2
- Attempt: 2b643ed5-facd-46c3-8d5a-9adc5b93a605
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:35:32.675Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定14宣言を、要件、製品経路、近接テストと照合した。読み取り専用で調査し、テストや実DBは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/github-oauth.test.ts|31|削除可|OAuth開始時のBinding形式と再利用防止は実際の開始経路を通す近接テストで観測される。不正Cookieの拒否も別途確認される。|src/app/api/auth/github/start/route.ts:40、tests/integration/github-oauth.test.ts:247、tests/integration/github-oauth.test.ts:283、tests/integration/github-oauth.test.ts:414: 静的照合
- CASE|tests/unit/github-oauth.test.ts|44|残す|ログイン開始時、固定GitHub宛先、Stateとcallbackの受け渡し、不要なscopeの不追加が壊れると認証不能または権限要求の拡大につながる。近接統合テストはProvider自体を置き換えている。|src/auth/github-oauth.ts:169、src/app/api/auth/github/start/route.ts:46、tests/integration/github-oauth.test.ts:62: 静的照合
- CASE|tests/unit/github-oauth.test.ts|62|削除可|空文字や改行入りStateはテストからProviderに直接渡した入力で、現行開始経路はサーバー発行のStateを渡し、例外時も固定失敗応答にする。外部callbackのState検証は別経路である。|src/app/api/auth/github/start/route.ts:37、src/auth/github-oauth.ts:104、tests/integration/github-oauth.test.ts:391、tests/integration/github-oauth.test.ts:405: 静的照合
- CASE|tests/unit/github-oauth.test.ts|77|残す|通常のOAuthコード交換とUser取得でリクエストや数値IDの変換が壊れるとログインできない、またはIdentityを誤って扱う。近接統合テストの認証結果はスタブである。|src/auth/github-oauth.ts:150、src/auth/github-oauth.ts:203、src/app/api/auth/github/callback/route.ts:101、requirements/02-project-access.md:64、tests/integration/github-oauth.test.ts:74: 静的照合
- CASE|tests/unit/github-oauth.test.ts|127|残す|GitHubの失敗応答、不正JSON、不正Identityが発生し得る。検証や固定エラー化が壊れると不正Identityの利用や認証情報の露出につながる。統合テストはProvider内部を実行しない。|src/auth/github-oauth.ts:134、src/auth/github-oauth.ts:142、src/auth/github-oauth.ts:251、tests/integration/github-oauth.test.ts:475: 静的照合
- CASE|tests/unit/github-oauth.test.ts|203|残す|OAuth設定の欠落や不正なcallback URIで起動時に安全に拒否できなければ認証不能や不正なリダイレクト設定につながる。空のClient IDと非HTTP URIをProvider境界で検証する。|src/auth/github-oauth.ts:70、src/auth/github-oauth.ts:81、src/auth/github-oauth.ts:182、tests/unit/awop-02-01-auth-server-production-runtime.test.ts:75: 静的照合
- CASE|tests/unit/github-oauth.test.ts|233|削除可|例外を投げるgetterを含むUser応答はテスト注入したResponseもどきであり、通常のHTTP JSON解析では生成されない。固定エラーとcause非公開は127行のケースで確認される。|tests/unit/github-oauth.test.ts:127、tests/unit/github-oauth.test.ts:243、src/auth/github-oauth.ts:134、src/auth/github-oauth.ts:251: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|336|残す|受諾成功時に認証済みUserへの指定Role付与、Audit、同一TransactionとSerializable指定が崩れると権限や原子性が損なわれる。実DBテストは成功状態を観測するが、同一Transactionの受け渡しを直接検査しない。|src/control-server/invite/invite-acceptance.ts:270、src/control-server/invite/invite-acceptance.ts:342、requirements/12-acceptance-scenarios.md:267、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:23: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|367|残す|使用済み・期限切れ・旧Token、権限を失った発行者、期限切れSessionで受諾を許すと不正参加につながる。実DBの近接ケースは発行者降格を検証するが、これら全条件の受諾Transactionでの再検査を代替しない。|src/control-server/invite/invite-acceptance.ts:260、src/control-server/invite/invite-acceptance.ts:274、src/control-server/invite/invite-acceptance-mapping.ts:118、requirements/02-project-access.md:58、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:89: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|410|残す|誤った確認コードや試行回数超過でMembershipが作られるとメール所有確認を迂回できる。Identity不一致はPortの防御的な異常ケースだが、同じ宣言に現実の拒否経路が含まれる。|src/control-server/invite/invite-acceptance.ts:287、src/control-server/confirmation-code/confirmation-code-verification-port.ts:584、requirements/02-project-access.md:56、requirements/02-project-access.md:57: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|453|統合後削除可|Audit失敗時の実DB rollbackは代替テストが確認するが、Membership作成例外時のInvite rollbackと内部情報を含む例外の秘匿は別途必要。515行のケースにMembership作成例外とPENDING・安全なエラーの観測を移してから削除する。|src/control-server/invite/invite-acceptance.ts:343、src/control-server/invite/invite-acceptance.ts:374、tests/unit/invite-acceptance.test.ts:515、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:144: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|483|削除可|同時受諾で一人だけ参加する要件は実DBの並行テストが確認し、条件付き更新自体もRepositoryテストが検証する。この宣言の偽Verificationは両試行を常に消費成功にするため、実際のCode競合を再現しない。|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:194、tests/unit/invite-repository.test.ts:457、tests/unit/invite-acceptance.test.ts:149、requirements/12-acceptance-scenarios.md:271: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|506|残す|Serializable競合は再試行可能なCONFLICTとして返し、任意例外は内部情報を含まない失敗にする。誤分類や詳細露出は競合時の応答と秘匿に影響する。|src/control-server/invite/invite-acceptance.ts:378、tests/invites/confirmation-code-route.test.ts:264: 静的照合
- CASE|tests/unit/invite-acceptance.test.ts|515|残す|確認コード消費後に条件付き更新が競合する、既存Membershipが見つかる、またはAuditが失敗する場合、消費や招待状態が残ると再試行不能や部分反映になる。実DBテストはAudit失敗を確認するが、他の二分岐は代替しない。|src/control-server/invite/invite-acceptance.ts:303、src/control-server/invite/invite-acceptance.ts:319、src/control-server/invite/invite-acceptance.ts:355、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:144: 静的照合

## Findings

- 報告（未検証）: 実DBテストは専用環境の条件付きである。ここでは代替としてのテスト内容を照合したものであり、実行成功を確認したものではない。
- 報告（未検証）: 233行は通常のHTTP JSON応答から到達しないgetter注入についての判定であり、実際のネットワーク例外の検証が不要という結論ではない。

## Follow-up

- なし
