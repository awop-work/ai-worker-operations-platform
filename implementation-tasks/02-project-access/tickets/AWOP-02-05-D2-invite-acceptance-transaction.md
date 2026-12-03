# AWOP-02-05-D2: Invite Acceptance Transaction

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 対応要件：`requirements/02-project-access.md` 4.2、4.3、`requirements/13-decisions.md` A-21
- 対応AC：AC-20、20.1共通安全確認
- 親チケット：AWOP-02-05
- 依存：AWOP-02-05-D1、AWOP-02-03の認可／Membership境界、AWOP-02-06の確認Code検証Port

## 目的

OAuth済みApplication SessionのUser、確認Code検証結果、Invite、Membershipを、受諾時の一つのTransactionへ結び付ける。

## Write Scope

- `src/control-server/invite/invite-acceptance.ts`
- `tests/unit/invite-acceptance.test.ts`
- `implementation-tasks/summaries/tickets/02-project-access/AWOP-02-05-D2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

AWOP-02-03のMembership Repository、OAuth／Session、確認Codeの所有ファイルは変更しない。Transaction-bound Membership操作PortはAWOP-02-03またはCoordinatorが別途受入し、D2はそのPortを利用する。

## 受け入れ条件

- [x] Inviteの状態、`expiresAt`、未使用、Token照合値、発行者の現在Admin権限、対象Identity、確認Code検証結果を受諾Transaction内で再確認する
- [x] 成功時だけInviteをACCEPTEDへ遷移し、指定標準RoleのMembershipを一件作る。失敗、期限切れ、取消し、拒否、旧Token、Issuer失効では成功副作用を残さない
- [x] 同一Inviteの同時受諾で勝者一件だけがMembershipを作り、敗者を再試行で成功へ変換しない
- [x] OAuth Token、確認Code平文、Project名、Project内Dataを保存・Log・Error・Responseへ流さない

## 検証

- [x] 状態、期限、Issuer失効、Identity不一致、Code失敗、旧Token、同時2受諾のUnit Test
- [x] Transaction-bound Membership PortがInvite更新と同一Transactionを維持することの契約確認
- [x] `npm run lint`、`npm run typecheck`、`git diff --check`

## 対象外

確認Codeの生成／Hash／10分期限／試行制限、OAuth、Session、既存Membership Repositoryの変更、API、Mail、UI、Runner、Map、Human Gate、横断E2E、Audit Writer。

## 実装停止条件

AWOP-02-06の検証Portと、AWOP-02-03側のTransaction-bound Membership操作が受入済みになるまで、Raw Prisma Insertや既存Repositoryの内側Transactionを迂回する実装を行わない。
