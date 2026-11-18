# invite-lifecycle-v6-independent-review-20261104 実行Summary

- Task: invite-lifecycle-v6-independent-review-20261104
- Worker: slot-2
- Attempt: 0faf2970-eaf2-4380-b0cb-4bd7f9f4edcf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T07:30:48.676Z

## 実行結果

静的レビューの結果、入力エラー移行は指定された簡素化条件を満たしていません。HTTP応答、認可、競合判定、メール送信順序には確認範囲で新たな実行時回帰を見つけませんでした。報告されたテストと限定型検査の実行結果は独立には検証していません。

## 変更Path

- なし

## 検証

- 指定されたソース、直接テスト、要件、2件の作業Summaryの静的確認: 実施。契約に従い、テスト、型検査、DB、メール、ブラウザ、ネットワークは実行していません。
- Workerが報告した直接テスト37件と限定型検査: Summary上は成功。テストコードは確認しましたが、実行ログと限定型検査の設定は提示されておらず、結果や対象範囲を独立に確認できません。

## Findings

- 報告（未検証）: [要修正] src/control-server/invite/invite-lifecycle-input.ts:145 と :512: createRawParserのfailInputは入力不正のたびに専用Errorをthrowし、createInviteLifecycleInputParserはその同一性をcatchで判定してINPUT_INVALIDに変換しています。Error生成、throw専用helper、例外による通常の入力判定が残るため、回りくどいエラーfactoryやthrow-only helperを取り除くという明示条件は未達です。提案: 入力検証の結果を明示的に返し、予期しない例外の固定エラー化は境界で維持してください。
- 報告（未検証）: [不足する直接検証] tests/unit/invite-lifecycle.test.ts:889 と :1116 は主に不正roleと不正ProjectContextを確認しています。prepareAdminRevoke、prepareTokenAction、prepareTokenRead、prepareConfirmationCodeMailの不正入力や、各preparerの予期しない例外とINPUT_INVALIDの区別を直接検証するケースは、報告された対象テスト内で確認できませんでした。修正時には各公開経路の代表的な不正入力と、依存障害を400に誤分類しないケースを追加してください。
- 報告（未検証）: [確認した事実] src/app/api/projects/[projectId]/invites/route-implementation.ts:261、src/app/api/projects/[projectId]/invites/[inviteId]/route-implementation.ts:181、src/app/api/invites/[token]/decline/route-implementation.ts:106 は、明示的なINPUT_INVALIDを400、CONFLICTを409、依存先の例外を固定の503に変換します。tests/project-invites/awop-09-19-c16-invite-read.test.ts:227 と :261 は偽装例外の秘匿と各変更routeの結果対応を確認しています。
- 報告（未検証）: [確認した事実] src/control-server/invite/invite-lifecycle.ts:382、:547、:586、:634、:673 は各preparerを利用します。管理操作は入力準備後に現在の管理権限を確認し、declineはtoken hashと対象Inviteを照合します。sendConfirmationCodeとreadByTokenHashは不正な内部入力を例外に変換し、production compositionの呼び出し元では固定の利用不可応答になります。
- 報告（未検証）: [確認した事実] src/control-server/invite/invite-lifecycle.ts:345 は信頼されたtransaction runnerの結果だけを競合として扱い、callback例外は固定の永続化エラーに変換します。issueとreissueはtransaction成功後にメールを送信します。src/auth/invite-production-composition.ts:115 も確認コードとAuditのtransaction後にメールを送信します。テストのrollbackはメモリ上の模擬であり、実DBの原子性の証明ではありません。
- 報告（未検証）: [未解決] callback内で発生する実際のPrisma P2034は固定の永続化エラーとして扱われます。実DB競合がどの位置で発生し、期待するHTTP応答になるかは、先行レビューと同様に未確認です。

## Follow-up

- 入力preparerの例外を使った通常制御を除去し、各公開経路の不正入力と予期しない例外の境界を直接検証してください。
- 統合時に専用テストDBで実競合、InviteとAuditのrollbackを検証し、ブラウザと実メールを含めた最終確認を行ってください。
- 限定型検査の対象設定と実行結果を確認可能な証拠として残してください。
