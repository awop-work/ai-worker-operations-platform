# test-case-audit2-cp-public-audit-email-comments-and-identity-2-small-1 実行Summary

- Task: test-case-audit2-cp-public-audit-email-comments-and-identity-2-small-1
- Worker: slot-1
- Attempt: 4c0bcf5e-a6c0-40b7-9005-c6f8c4f63b37
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:35:49.102Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の21宣言を静的に照合した。18件は残す、3件は既存の代替テストにより削除可と判定した。ファイル変更やテスト実行は行っていない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|135|残す|Task閲覧可能な各Roleの取得・投稿、応答の投稿者表示、サーバー確定の投稿者と本文が壊れると閲覧や投稿の契約が崩れる。近いDBテストはMEMBER中心で全Roleと表示名を検証しない|src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:175、:268；tests/integration/awop-09-14-C1/task-comment-api.test.ts:37、:91；spec:requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|190|残す|CSRF token欠落または異なるOriginからのPOSTが認証・保存前に拒否されなければ、第三者サイトによる投稿を許す。DBテストはtoken欠落のみで異なるOriginと認証前の拒否を検証しない|src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:117、:273；tests/integration/awop-09-14-C1/task-comment-api.test.ts:135: 静的照合
- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|219|残す|空白・長大・不正JSON・サーバー所有項目を含むPOSTの拒否が壊れると無効なコメントやクライアント指定IDを受け入れ得る|src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:130、:279；spec:requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|241|残す|未認証、権限拒否、存在しないTask、別ProjectのTaskでGET・POSTを遮断できなければコメントの漏洩や不正投稿につながる。DBテストはGETの一部条件を扱うがPOST全条件は扱わない|src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:175、:220；tests/integration/awop-09-14-C1/task-comment-api.test.ts:119；spec:requirements/09-interface-and-artifacts.md:69: 静的照合
- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|315|残す|保存層の例外がGETまたはPOSTに伝播するとDBエラー等を外部へ露出し得る。例外に紛らわしいcodeがあっても安定した503にする境界を確認する|src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:245、:285；tests/unit/awop-09-14-C0-task-comment-repository.test.ts:274: 静的照合
- CASE|tests/unit/awop-09-14-C1-task-comment-api.test.ts|340|残す|認可後にTaskが削除される競合ではRepositoryがnot_foundを返し、HTTPの404変換が壊れると利用者に誤った障害応答を返す。invalid・forbiddenは通常のroute検証後には到達しにくいが、この宣言は実際の競合も含む|src/control-server/persistence/task-comment-repository.ts:379、:413；src/control-server/task-comments/task-comment-web-operation.ts:29；src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-implementation.ts:231: 静的照合
- CASE|tests/unit/awop-09-15-C0-current-user-api.test.ts|54|残す|有効セッションの本人IDと表示名の正規化、no-storeが壊れると本人表示や応答の秘匿に影響する。DBテストは成功応答を検証するが空白除去とno-storeは検証しない|src/app/api/auth/me/route-implementation.ts:81、:118；tests/integration/awop-09-15-C0/current-user-api.test.ts:163: 静的照合
- CASE|tests/unit/awop-09-15-C0-current-user-api.test.ts|64|削除可|アプリ表示名が空白のときGitHub名へfallbackする現行経路は、同じrouteと実DB読取を使う既存テストが同じ入力・200応答を検証する|src/app/api/auth/me/route-implementation.ts:102；tests/integration/awop-09-15-C0/current-user-api.test.ts:170: 静的照合。代替は専用DB条件で実行が必要
- CASE|tests/unit/awop-09-15-C0-current-user-api.test.ts|74|残す|cookie欠落・不正形式・期限切れで本人情報を読まず401にする境界が壊れると未認証での読取や誤応答につながる。DBテストは期限切れを扱うがcookie欠落・不正形式と読取抑止を扱わない|src/app/api/auth/me/route-implementation.ts:85；tests/integration/awop-09-15-C0/current-user-api.test.ts:181: 静的照合
- CASE|tests/unit/awop-09-15-C0-current-user-api.test.ts|103|残す|DB読取失敗や表示可能な名前がないデータで安全な503とno-storeを返せなければ、内部障害の露出や誤った本人表示につながる|src/app/api/auth/me/route-implementation.ts:102；tests/unit/awop-09-15-C0-current-user-api.test.ts:103: 静的照合
- CASE|tests/unit/awop-mailpit-invite-mail.test.ts|55|残す|ローカル招待・確認コード送信時に宛先やURL・コードが欠けると招待を完了できず、Project名混入は秘匿要件に反する。Resendは別adapterで代替しない|src/control-server/invite/mailpit-invite-mail-adapter.ts:16、:40；spec:requirements/02-project-access.md:56、:60；tests/unit/awop-resend-invite-mail.test.ts:15: 静的照合
- CASE|tests/unit/awop-mailpit-invite-mail.test.ts|77|残す|Mailpitの設定URLが外部ホスト、認証情報、pathやqueryを許すとローカル用の招待情報が意図しない宛先へ送られ得る|src/control-server/invite/mailpit-invite-mail-adapter.ts:8；src/auth/server-production-runtime.ts:947: 静的照合
- CASE|tests/unit/awop-mailpit-invite-mail.test.ts|83|残す|本番または外部向け開発URLでローカルMailpitが有効になると招待メールの配送先と機密境界が崩れる。adapter単体のlocalhost検査とは別のruntime構成条件|src/auth/server-production-runtime.ts:946；tests/unit/awop-mailpit-invite-mail.test.ts:77: 静的照合
- CASE|tests/unit/awop-mailpit-invite-mail.test.ts|115|残す|MailpitのHTTP失敗・不正応答・通信例外時にadapterのエラーへ応答本文やtokenが混入すると、そのエラーを扱う呼出側で漏洩し得る。外側のmail boundaryも別途例外を隠すため公開API漏洩の直接証明ではない|src/control-server/invite/mailpit-invite-mail-adapter.ts:30；src/control-server/invite/invite-mail-boundary.ts:203: 静的照合
- CASE|tests/unit/awop-resend-invite-mail.test.ts|15|残す|本番メール送信の宛先・認証・本文・確認コードが壊れると招待できず、不要なProject情報混入やredirect許可は機密情報送信につながる。Mailpitは別adapter|src/control-server/invite/resend-invite-mail-adapter.ts:23、:32；spec:requirements/09-interface-and-artifacts.md:166；tests/unit/awop-mailpit-invite-mail.test.ts:55: 静的照合
- CASE|tests/unit/awop-resend-invite-mail.test.ts|55|残す|不正形式や改行を含む設定credentialを起動時に拒否しなければ、不正なAuthorization headerや送信不能な設定を許す。runtime構成テストは代表的な不正値のみを扱う|src/control-server/invite/resend-invite-mail-adapter.ts:16；src/auth/server-production-runtime.ts:474；tests/unit/awop-resend-invite-mail.test.ts:114: 静的照合
- CASE|tests/unit/awop-resend-invite-mail.test.ts|64|残す|Resendの認証失敗、制限、不正な成功応答、通信例外でprovider本文や秘密情報を含む例外がadapterから漏れると呼出側に機密が渡り得る。外側のmail boundaryにも別のマスクがある|src/control-server/invite/resend-invite-mail-adapter.ts:47；src/control-server/invite/invite-mail-boundary.ts:203: 静的照合
- CASE|tests/unit/awop-resend-invite-mail.test.ts|84|残す|credential名が未指定、不正、存在しない、または有効な場合のruntime接続が壊れると、不適切なファイル参照や招待メール不能につながる。adapter単体のcredential文字列検査では構成を代替できない|src/auth/server-production-runtime.ts:474、:946；tests/unit/awop-resend-invite-mail.test.ts:55: 静的照合
- CASE|tests/unit/github-identity.test.ts|74|削除可|初回ログイン時のUUID、GitHub数値IDをキーとするupsert、初期値はruntime owner経由の既存テストが同じ実装の引数と戻り値を検証する。この宣言の模擬rowもその引数から構築される|src/auth/github-identity.ts:13；tests/unit/auth-server-runtime-owner.test.ts:493；tests/unit/github-identity.test.ts:43: 静的照合
- CASE|tests/unit/github-identity.test.ts|106|残す|既存ユーザーのGitHub名変更時に同一Userを再利用し、アプリ表示名とversionを保持できなければ本人の設定や関連データが損なわれる。初回upsertの引数検証だけでは既存rowの結果を示さない|src/auth/github-identity.ts:17；tests/unit/auth-server-runtime-owner.test.ts:493；spec:requirements/02-project-access.md:64: 静的照合
- CASE|tests/unit/github-identity.test.ts|135|削除可|同じ数値IDでの再ログインと名前変更は既存rowからの再利用テストが検証し、数値IDをupsert keyにすることはruntime ownerテストが実装引数で検証する。これら両方を代替として維持する|tests/unit/github-identity.test.ts:106；tests/unit/auth-server-runtime-owner.test.ts:493；src/auth/github-identity.ts:17: 静的照合

## Findings

- 報告（未検証）: 削除可の3件は、挙げた代替テストを維持することが前提。current-userの代替は専用DBを必要とし、skipを成功と扱えない。
- 報告（未検証）: コメントのRepository結果変換テストには通常のroute入力から到達しにくい状態も含まれるが、Task削除との競合で発生し得るnot_foundのHTTP変換があるため、宣言全体を残すと判定した。
- 報告（未検証）: メールadapterのエラーマスクには外側のboundaryによる追加防御がある。各adapter自体の例外の秘匿を確認する目的で残すと判定した。

## Follow-up

- なし
