# control-invite-lifecycle-migration-review-20261104 実行Summary

- Task: control-invite-lifecycle-migration-review-20261104
- Worker: slot-2
- Attempt: 797f5483-259f-4dfe-a84a-12f0edad8b0f
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-04T04:33:40.788Z

## 実行結果

読み取り範囲内で入力検証、transaction、HTTP 応答の移行方針を特定した。全 production consumer の網羅と、信頼できる DB conflict 判定の確定には範囲外の確認が必要。

## 変更Path

- なし

## 検証

- 対象 source、tests、指定 requirements、前回 Summary、git status、HEAD を読み取り: 現作業ツリーには対象領域の既存変更がある。HEAD は 033f0e0089d495ad2168a0c0b6e4bc529a412bf8。実行禁止のためテスト、型検査、DB、メールは実行していない。

## Findings

- 報告（未検証）: 観測: src/control-server/invite/invite-lifecycle.ts:86-165 が error family と8種類の code を定義する。入力不正、configuration、invariant、persistence、audit、token issuance、mail、transaction conflict が producer である。HEAD は独自 constructor、現在の作業ツリーは defineErrorFamily を使用している。
- 報告（未検証）: 観測: src/app/api/projects/[projectId]/invites/route-serialization.ts:52-64,222-230 は任意の thrown object の code を読み、INPUT_INVALID を400、CONFLICTを409、その他を unavailable にする。collection POST の issue/reissue と item DELETE の revoke がこの分類を使用する。偽装した code も分類されるため、移行時にこの判定を継承しない。
- 報告（未検証）: 観測: issue、reissue、revoke、decline、expire、readByTokenHash、read、sendConfirmationCode は公開 operation で、各 prepare は認可、token 発行、repository 読み取り、transaction、mail より前に実行される。read は readByTokenHash に委譲する。src/auth/invite-production-composition.ts:132,151-158 と integration fixtures も直接呼び出す。指定範囲外の consumer は検索しておらず、全 production consumer の網羅は確認できない。
- 報告（未検証）: 提案: invite-lifecycle-input.ts の createInviteLifecycleInputParser と throw-only callbacks を除き、prepareAdminIssue、prepareAdminRevoke、prepareConfirmationCodeMail、prepareTokenAction、prepareExpire、prepareTokenRead を明示的な成功／入力不正 result にする。field は固定の InviteLifecycleField だけを保持し、値を含めない。各公開 operation の最初で結果を分岐し、副作用前に入力不正を返す。parseTokenMaterial は別の token issuance 失敗 result、clock の日付検証は invariant 用に分ける。既存の descriptor、許可キー、正規化、session、ProjectContext の検査順と意味を維持する。
- 報告（未検証）: 提案: issue/reissue/revoke の InviteLifecycleDecision に INPUT_INVALID と CONFLICT を追加し、ルートは返却された outcome をそれぞれ400／409に変換する。DENIED と ACCEPTED は従来のままとし、throw は固定の unavailable にする。decline、expire、read、readByTokenHash、sendConfirmationCode は現在の返り値と直接 caller を考慮し、入力不正の明示 result を採るなら production composition と token route 側の契約変更が必要。既存 caller の変更範囲を確認できるまでは、これらの互換方針は未確定。
- 報告（未検証）: 提案: configuration、invariant、persistence、audit、token issuance、mail は固定文言の built-in Error に置換し、外部例外や値を message、cause、response に含めない。readPendingInviteId、authorizeAdmin、issueToken、findInviteByTokenHash、appendAudit、mail wrapper の catch は固定文言に置換する。mail は issue/reissue の commit 後に送信される現在の順序を保つ。
- 報告（未検証）: 提案: runTransaction 内の各呼び出しにつき局所の rollback 用 Error インスタンスを生成し、transaction callback が管理する明示 result と対応付ける。書き込み後の失敗では callback 内でその同一インスタンスを throw し、transactionRunner が reject した後に同一性を確認して結果へ変換する。audit や invariant の失敗も例外を callback 外まで伝えて rollback させ、固定文言の Error に変換する。戻り値だけで callback を正常終了すると commit されるため不可。reissue の null は現状 DENIED であり、既存の pre-write／transition 不成立の意味を変えない。decline と expire も同じ runTransaction を使う。
- 報告（未検証）: 未解決: invite-lifecycle.ts:313-320,869-880 は任意 object の code=P2034 を conflict と扱う。書き込み後の callback 例外と commit 時の真の serialization conflict を区別し、untrusted error の property を信用しないためには、信頼できる Prisma transaction 境界での識別方法と injected transactionRunner の契約が必要。scope 外の repository／Prisma composition を確認せず、現状と同等の全 conflict を安全に409へ分類できるとは断定できない。
- 報告（未検証）: 観測: tests/unit/invite-lifecycle.test.ts は invalid role・untrusted context、mail と audit error code、issue/reissue rollback を検証する。更新時は固定文言・明示 outcome に合わせ、revoke の書き込み後 audit 失敗、reissue の旧 invite 復元、偽装 code／secret 非露出、各入力不正の副作用なし、commit conflict の409と一般例外の unavailable を追加確認する。tests/project-invites と tests/integration/awop-02-05-invite-lifecycle の fixture と route の呼び出しも更新対象候補。
- 報告（未検証）: 観測: requirements/02-project-access.md:52-61 と requirements/12-acceptance-scenarios.md:263-271 は、再発行時の旧 PENDING 失効、取消し、7日有効、秘密の非保存と Project 情報の非露出を要求する。実 DB の rollback・競合と mail は後続検証に残る。
- 報告（未検証）: 提案: 実装後の局所確認は tests/unit/invite-lifecycle.test.ts と関連 route tests、npm run typecheck:web:run、npm run typecheck:control-plane-tests。DB integration は専用 test DB の後続 gate で実施し、skip を成功扱いにしない。

## Follow-up

- 全 consumer の確認のため、指定 read scope 外の lifecycle import・route・repository・transaction production composition を調査対象に追加する。
- 信頼できる Prisma conflict 識別と直接 caller の入力不正契約を確定してから実装する。
