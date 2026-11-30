# test-case-audit2-cp-public-audit-email-comments-and-identity-1-small-2 実行Summary

- Task: test-case-audit2-cp-public-audit-email-comments-and-identity-1-small-2
- Worker: slot-3
- Attempt: 8fe07768-d9f5-4591-b301-d37fc7b4356d
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:35:14.887Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の18宣言を照合した。17宣言は残し、テスト内で作られた依存先の不正応答を扱う1宣言は削除可と判断した。読み取り専用で調査し、テストは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-invite-production-composition.test.ts|84|残す|存在しない、Token不一致、取消済み、期限到達の招待に確認コード発行・再発行を要求すると、発行、監査、メールを伴わず拒否する必要がある。壊れると無効な招待にコードを送る。ルート側の拒否テストは注入された結果の扱いであり、production composition の事前条件を代替しない。|src/auth/invite-production-composition.ts:101; tests/invites/confirmation-code-route.test.ts:230; requirements/02-project-access.md:55: 読取照合
- CASE|tests/integration/awop-invite-production-composition.test.ts|127|残す|招待発行からコード発行、受諾、再利用拒否までの実DB接続で、MembershipとInvite状態、監査へのToken・コード非混入を確認する。配線が壊れると参加不能、二重参加、秘密露出が起こり得る。単体受諾テストは実compositionとDBを代替しない。|src/auth/invite-production-composition.ts:42; tests/unit/invite-acceptance.test.ts:336; requirements/02-project-access.md:56: 読取照合
- CASE|tests/integration/awop-invite-production-composition.test.ts|172|残す|確認コードのメール送信失敗後に再発行すると旧世代が失効し新世代を送信でき、監査にコードを残さずプロバイダー詳細も外へ出さない必要がある。故障時は参加復旧不能または秘密露出につながる。|src/auth/invite-production-composition.ts:115; tests/integration/awop-invite-production-composition.test.ts:206; requirements/12-acceptance-scenarios.md:269: 読取照合
- CASE|tests/integration/awop-invite-production-composition.test.ts|233|残す|非管理者の招待発行を拒み、管理者のメール配信失敗を安全な応答とFAILED監査に反映する実DBの配線を検証する。故障時は権限外送信、障害追跡不能、プロバイダー詳細の漏出が起こる。|src/auth/invite-production-composition.ts:42; tests/integration/awop-invite-production-composition.test.ts:243; requirements/02-project-access.md:53: 読取照合
- CASE|tests/integration/awop-invite-production-composition.test.ts|260|残す|既存メンバーが招待を受諾する場合、409を返し招待、確認コード、監査を消費しない実DB経路を検証する。単体のロールバック試験はproductionのMembership判定とHTTP応答を代替しない。|src/auth/invite-production-composition.ts:70; tests/unit/invite-acceptance.test.ts:515; tests/integration/awop-invite-production-composition.test.ts:280: 読取照合
- CASE|tests/integration/github-identity.test.ts|68|残す|同じGitHub数値IDで再ログインし名前が変わった場合に同一Userを再利用し、別IDは分離してSessionへ接続する。故障時は既存の所属や権限と異なるIdentityになる。メモリ単体テストはPrisma一意制約と実DBのupsertを代替しない。|src/auth/github-identity.ts:13; prisma/schema.prisma:10; tests/unit/github-identity.test.ts:135; requirements/02-project-access.md:64: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|66|残す|実際の監査追加時にProject、主体、対象、相関ID、digest、日時と安全なmetadataが保持される必要がある。欠落や変換の回帰は監査の帰属・追跡を損なう。|src/control-server/audit/audit-event-contract.ts:965; src/control-server/persistence/audit-event-store.ts:352; tests/integration/awop-09-10-audit-event-store.test.ts:194: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|91|残す|監査追加時に信頼済みProject Contextがなく、またはProject対象IDが異なる入力を拒否する。故障時は監査を別Projectに帰属させ得る。|src/control-server/audit/audit-event-contract.ts:972; src/control-server/audit/audit-event-contract.ts:980; src/control-server/persistence/audit-event-store.ts:352: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|115|残す|監査入力に生payload、ネストされたmetadata、本文に相当するキーや秘密値が混入した場合の拒否・伏字を検証する。故障時は永続監査に本文や秘密が残る。|src/control-server/audit/audit-event-contract.ts:965; src/control-server/audit/audit-event-contract.ts:1019; src/control-server/persistence/audit-event-store.ts:352: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|169|残す|監査分類や必須digestが不正・欠落した入力を拒否する。故障時は分類不能または検証情報のない監査が永続化され得る。aliasの観測だけでなく有限分類と必須項目を含む。|src/control-server/audit/audit-event-contract.ts:986; src/control-server/audit/audit-event-contract.ts:1038; src/control-server/persistence/audit-event-store.ts:352: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|204|残す|招待監査の許可イベントを受け入れ、不正な分類や対象を拒否する。故障時は招待操作の監査が失敗するか誤分類される。production受諾はこのnarrow append境界を利用する。|src/control-server/audit/audit-event-contract.ts:994; src/control-server/audit/audit-event-contract.ts:1065; src/auth/invite-production-composition.ts:70: 読取照合
- CASE|tests/unit/audit-event-contract.test.ts|241|残す|Artifact削除後の監査metadataを保持し、lifecycle分類とbodyStateの不整合を拒否する。故障時は削除証跡の欠落または誤った状態の記録につながる。ingressの近いテストは正規化を扱い、この共通append境界の直接検証とは異なる。|src/control-server/audit/audit-event-contract.ts:1019; src/control-server/artifact/artifact-share-ingress.ts:1139; tests/unit/awop-09-08-artifact-share-ingress.test.ts:327: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|165|残す|コメント投稿時の本文正規化、サーバー生成情報、投稿者、順序付き一覧とTask状態の不変を検証する。故障時は利用者が履歴や投稿者を正しく見られない。APIテストはrepositoryを実装した永続経路の代替ではない。|src/control-server/persistence/task-comment-repository.ts:151; src/control-server/persistence/task-comment-repository.ts:378; tests/unit/awop-09-14-C1-task-comment-api.test.ts:135; requirements/09-interface-and-artifacts.md:69: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|210|残す|別ProjectのTask IDや存在しないTaskへの一覧・投稿を拒否する。故障時はProjectを越えたコメントの閲覧や書込みが起こり得る。APIの認可テストはrepositoryの複合スコープを代替しない。|src/control-server/persistence/task-comment-repository.ts:378; src/control-server/persistence/task-comment-repository.ts:413; tests/unit/awop-09-14-C1-task-comment-api.test.ts:241; requirements/09-interface-and-artifacts.md:69: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|241|残す|偽造Project Context、空白・長すぎる本文、クライアント所有IDを永続化前に拒否する。故障時は不正な投稿やスコープ逸脱が起こる。APIの入力テストはrepository境界を直接通さない。|src/control-server/persistence/task-comment-repository.ts:151; src/control-server/persistence/task-comment-repository.ts:174; tests/unit/awop-09-14-C1-task-comment-api.test.ts:219; requirements/09-interface-and-artifacts.md:69: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|260|残す|保存途中の依存先エラーで挿入を巻き戻し、SQL詳細を含まない安定したエラーに変換する。故障時は失敗と表示された投稿が残るか内部情報が漏れる。|src/control-server/persistence/task-comment-repository.ts:378; src/control-server/persistence/task-comment-repository.ts:404; tests/unit/awop-09-14-C1-task-comment-api.test.ts:315: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|279|削除可|依存先が特定の偽エラーコードを付ける場合と、挿入直後に入力と異なる空本文を返す場合は、このテストの偽クライアントが作る条件であり、現行Prisma経路の入力と対応しない。通常の依存先エラーの秘匿とロールバックは260行が検証する。|tests/unit/awop-09-14-C0-task-comment-repository.test.ts:260; tests/unit/awop-09-14-C0-task-comment-repository.test.ts:284; src/control-server/persistence/task-comment-repository.ts:389: 読取照合
- CASE|tests/unit/awop-09-14-C0-task-comment-repository.test.ts|295|残す|表示名が空またはnullの場合にGitHub名へフォールバックし、両方使えない場合は挿入を巻き戻す。Userの表示名はnullableであり、故障すると投稿者を表示できない、または失敗した投稿が残る。型外の数値ケースだけで判定しない。|prisma/schema.prisma:10; src/control-server/persistence/task-comment-repository.ts:267; src/control-server/persistence/task-comment-repository.ts:401; requirements/09-interface-and-artifacts.md:69: 読取照合

## Findings

- 報告（未検証）: HEADが指定コミットと一致することを確認した。実DBテストを含め、テストや実アプリは起動していない。
- 報告（未検証）: 279行の削除判断は、その宣言内の偽エラーコードと挿入結果の改変を対象とする。実際の保存失敗の安全なエラーとロールバックを検証する260行は残す。

## Follow-up

- なし
