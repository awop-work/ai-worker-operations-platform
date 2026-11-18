# invite-conflict-adapter-final-review-20261104 実行Summary

- Task: invite-conflict-adapter-final-review-20261104
- Worker: slot-1
- Attempt: 5734ed42-6206-47ed-a356-432622d40836
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:40:02.891Z

## 実行結果

読み取り専用レビューを完了しました。以前の例外偽装による誤分類は、指定された信頼境界では修正されています。実DBでの競合とロールバックは未検証です。可読性に関する指定には、競合判定の混合条件が残っています。

## 変更Path

- なし

## 検証

- 実行なし: 契約に従い、テスト、DB、ネットワーク、メールを使用せず、対象コード、要件、既存テストと引継ぎを確認しました。

## Findings

- 報告（未検証）: 要修正・可読性: src/control-server/invite/invite-lifecycle.ts:414 は callback 由来か、Prisma の型か、P2034 かという異なる3条件を一つの条件式に混在させています。複雑な混合条件を避けるという今回の指定に照らし、判定を段階的に分ける余地があります。throwing Proxy/getter を固定失敗へ変換する例外保護は維持する必要があります。
- 報告（未検証）: 確認した事実: src/control-server/invite/invite-lifecycle.ts:401 では callbackFailed が各トランザクション呼び出し内にあり、callback の例外を固定 Error として再送出します。callback 由来の偽装 Prisma prototype、native Error、throwing Proxy/getter は競合判定に渡らず、注入 runner の例外も同ファイル:807 の境界で固定失敗になります。分類処理自体の例外も捕捉されます。
- 報告（未検証）: 確認した事実: 明示的 runner port は COMMITTED または CONFLICT を返す特権境界です。既定 adapter は callback 成功後に信頼された Prisma transaction 自体から返る P2034 を CONFLICT に変換します。src/auth/invite-production-composition.ts:33 は runner を注入せず、src/auth/server-production-runtime.ts:956 は既定で PrismaClient を構築します。callback 内で発生した P2034 は安全な失敗として扱われます。
- 報告（未検証）: 確認した事実: callback の失敗は握りつぶされず transaction に再送出され、issue/reissue のメール送信は COMMITTED の後です。内部 callback と外側 runner の固定 Error は、それぞれ transaction への安全な再送出と注入 runner の例外保護を担っており、単純な重複とは判断しません。
- 報告（未検証）: 確認した事実: 発行・再発行、取消し、拒否の直接ルートは CONFLICT を 409 INVITE_CONFLICT に対応付け、予期しない例外は既存の安全な応答へ渡します。該当箇所は src/app/api/projects/[projectId]/invites/route-implementation.ts:273、src/app/api/projects/[projectId]/invites/[inviteId]/route-implementation.ts:194、src/app/api/invites/[token]/decline/route-implementation.ts:120 です。
- 報告（未検証）: 検証の限界: tests/unit/invite-lifecycle.test.ts:418 は注入 runner の偽装例外、同:489 は callback の偽装例外を扱い、同:461 は偽 transaction による競合と rollback を扱います。これらは PostgreSQL／Prisma における実際の競合発生位置、Invite と Audit の原子性、実メールの非送信を証明しません。テストは今回実行していません。

## Follow-up

- 競合判定を段階的に整理し、既存の例外保護と信頼境界を維持してください。
- 別途許可された専用テストDB環境で、実際の競合と Audit 失敗時の rollback、およびメール非送信を確認してください。
