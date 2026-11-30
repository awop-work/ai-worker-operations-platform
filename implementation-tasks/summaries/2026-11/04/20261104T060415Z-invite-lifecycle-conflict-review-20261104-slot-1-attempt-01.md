# invite-lifecycle-conflict-review-20261104 実行Summary

- Task: invite-lifecycle-conflict-review-20261104
- Worker: slot-1
- Attempt: 491daa27-3a1c-47a2-b48b-505e2005ea8a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-04T06:04:15.856Z

## 実行結果

読み取り専用レビューを完了しました。競合の分類と伝播に現行の欠陥があり、実DBでのロールバックと実メール配信は未検証です。ファイル変更やテスト実行は行っていません。

## 変更Path

- なし

## 検証

- 実行なし: 契約に従いテスト、DB、メール、ネットワークを使用せず、差分・要件・既存テストを確認しました。

## Findings

- 報告（未検証）: 現行の欠陥: src/control-server/invite/invite-lifecycle.ts:269 の instanceof は真正性を保証しません。PrismaClientKnownRequestError.prototype を継承し code が P2034 の偽オブジェクトも CONFLICT になります。また、getPrototypeOf が投げる Proxy や code getter が投げる Prisma エラー型オブジェクトでは分類処理自体が例外を投げ、安全な persistence エラーへの変換を迂回します。旧実装は code 読み取りを try/catch していました。tests/unit/invite-lifecycle.test.ts:414 は通常のオブジェクトと Error だけを偽装例として扱っており、これらを検出しません。
- 報告（未検証）: 現行の欠陥: src/control-server/invite/invite-lifecycle.ts:283 の reissue 中の findFirst と同ファイル:843 の Audit Append は、実際の P2034 を含む全例外を先に別の Error に変換します。その箇所で P2034 が発生した場合、runTransaction は CONFLICT にできず、HTTP 呼び出しは 409 ではなく 503 になります。外側の transactionRunner が直接 P2034 を投げるテストだけでは、この経路を検証できません。トランザクション内の各境界で真正な競合を保持し、それ以外を安全に変換する必要があります。
- 報告（未検証）: 確認した事実: runTransaction は Serializable transaction の完了後に COMMITTED を返し、issue、reissue、revoke、decline、expire はそれぞれ CONFLICT を先に返します。issue と reissue のメール送信はその後にあるため、認識された競合時には呼び出されません。コミット済み結果の accepted／denied 分岐も従前の構造を維持しています（src/control-server/invite/invite-lifecycle.ts:404、:452、:563、:600、:646、:774）。
- 報告（未検証）: 確認した事実: collection の発行・再発行、item の取消し、token の拒否は明示的 CONFLICT を既存の 409 INVITE_CONFLICT に対応付けます。入力不正は 400、認証・CSRF・管理権限の拒否は 403、通常の予期せぬ例外は 503 とする既存の境界を通ります。該当する routes と src/app/api/projects/[projectId]/invites/route-serialization.ts:98 を確認しました。tests/project-invites/awop-09-19-c16-invite-read.test.ts:230 は偽の旧エラーと正式な入力不正を、同:265 は4つの HTTP 競合経路を検証しています。
- 報告（未検証）: 確認した事実: 入力不正のエラーファミリーと factory は src/control-server/invite/invite-lifecycle.ts:105 に残っています。指定された実行 Summary はこれを親タスクに残した意図的な中間状態と明記しているため、本レビューの現行欠陥とは扱いません。
- 報告（未検証）: テスト上の制約: tests/unit/invite-lifecycle.test.ts:456 のロールバックはメモリの snapshot をテスト側で復元する偽トランザクションです。PostgreSQL／Prisma による実際の Invite と Audit の原子性や、実メールの非配信は証明していません。Summary にも実DB・実メール未検証と記載されています。

## Follow-up

- 競合分類の偽装・例外を投げる値、および reissue の検索と Audit Append からの真正な P2034 を対象に修正と回帰検証を行ってください。
- 別途許可された環境で専用テストDBを用い、競合時の Invite／Audit のロールバックとメール非送信を検証してください。入力不正ファミリーの移行は親タスクで継続してください。
