# AWOP-10-18-C3-R6: Invite Mail境界整理

- 状態：IN_PROGRESS
- 優先度：P2
- 見積もり：1.5人日
- 対応要件：なし（既存AWOP-02-05／AWOP-09-07のInvite／Mail契約を保った保守性整理）
- 親チケット：AWOP-10-18
- 関連Ticket：AWOP-10-18-C3-R4、AWOP-10-18-C3-F2、AWOP-02-05、AWOP-09-07
- 依存：AWOP-10-18-C3-R4の受入済みSnapshot、AWOP-02-05とAWOP-09-07の受入済み契約

## 目的

`invite-lifecycle.ts`のInvite aggregate／status mutation／serializable transaction／audit orchestrationをFacadeとして維持しながら、独立したMail delivery責務を専用内部Moduleへ整理する。招待・確認Codeの許可Payload、Server-owned recipient binding、post-commit delivery、Recorder fail-closed、Secret非記録の境界を変えず、Invite transaction coreとMail adapterの変更理由・Test境界を分ける。

## Write Scope

- `src/control-server/invite/invite-lifecycle.ts`
- `src/control-server/invite/invite-mail-boundary.ts`（必要な新規内部Mail boundary Module）
- `tests/unit/invite-lifecycle.test.ts`（Mail boundary整理に必要な既存Testまたは追加Testだけ）
- `tests/integration/awop-09-07-invite-mail-adapter.test.ts`
- `tests/integration/awop-02-05-invite-lifecycle/fixtures.ts`（公開型境界の更新が必要な場合の最小更新だけ）
- `implementation-tasks/summaries/AWOP-10-18-C3-R6/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/control-server/invite/invite-contract.ts`、`invite-repository.ts`、API Route、confirmation-code lifecycle、Schema／Migration、Package／CI、外部Mail provider設定、Ticket statusは変更しない。Invite lifecycleの公開型・Error・aliasは既存Facadeから解決できる状態を維持し、別の互換Layerや重複型を追加しない。

## 対象

- [ ] invitation／confirmation Mail payload、fixed HTTPS URL validation、delivery attempt／recordingを独立したMail boundaryの責務として整理する
- [ ] `invite-lifecycle.ts`を公開入口として維持し、Invite issue／reissue／revoke／decline／expire／readとtransaction／audit orderingをFacadeに残す
- [ ] `sendConfirmationCode`のrecipientをServer-owned Inviteまたは承認済みOpaque Delivery Contextから解決し、任意Claimとの不一致をProvider送信前に拒否する
- [ ] Providerへ渡すPayloadを許可項目（宛先、招待URL、招待Token、確認Code）に限定し、Project情報と追加metadataを渡さない
- [ ] Mail failureをInvite transactionのcommit後に扱い、Delivery Recorderの失敗を成功扱いにせず、confirmation code処理がInvite／Codeをmutateしないことを確認する
- [ ] 既存Unit／Mail Adapter Integration Testの契約境界と環境Gateを、同じ意味のまま確認する

## 対象外

- Invite status mutation、reissueの旧Pending無効化、serializable transaction、audit append、token／confirmation code persistenceの挙動変更
- Project名・Project内データを含む新規Payload、Provider idempotency metadata、外部Provider接続設定の追加
- `invite-contract.ts`、Repository／API Route、confirmation-code lifecycle、Schema／Migration、無関係なTest／設定／依存Packageの変更
- 行数だけを理由にしたInvite aggregate transactionの分割、不要な抽象化、全体回帰Commandの反復

## 受け入れ条件

- [ ] `invite-lifecycle.ts`が従来の公開Facadeとして全既存Callerから解決し、公開type／Error／aliasに意図しない破壊的変更がない
- [ ] Mail boundaryがInvite aggregate stateを所有せず、Invite transaction／audit orderingを迂回しない
- [ ] invitation／confirmationのProvider Payloadに許可項目以外がなく、Project情報、Token／CodeのLog・Audit・Delivery recordへの平文混入がない
- [ ] Server-owned recipient binding、固定`https://awop.app` URL、post-commit Mail、delivery failure／retry、Recorder必須・fail-closed境界が維持される
- [ ] confirmation codeの送信はInvite／Codeを発行・再有効化・変更せず、古いCodeを再有効化しない
- [ ] 変更はWrite Scope内に限られ、不要な再Export、互換Layer、重複型、依存Packageが増えていない
- [ ] SummaryにMail boundaryの責務、Invite coreとの境界、不変条件、Caller／Test Evidence、維持したtransaction orderingを記録する

## 検証

- [ ] `npm run typecheck:repository-remaining`
- [ ] `npm run build:repository-remaining:compiled`
- [ ] Invite lifecycle UnitとAWOP-09-07 Mail Adapter Integrationのcompiled Test
- [ ] recipient binding、許可Payload、fixed HTTPS origin、post-commit order、delivery failure／retry、Secret非記録の局所Testまたはsmoke
- [ ] 変更Pathのtarget ESLintと`git diff --check`
- [ ] 公開Facade／Route／fixtureのimport smokeを確認し、Mail boundaryからInvite lifecycleへのruntime cycleがないことを記録する

## 実装メモ

行数削減ではなく、Mail deliveryの独立した変更理由・Test境界を抽出するTicketである。Invite aggregateのstatus／version／Project scope／authorization／auditを同じserializable transactionへ残す。ProviderへStable Idempotency Key等の許可外metadataを追加しない。既存公開入口のre-exportは必要最小限にする。

## Coordinator実行記録

- Group：AWOP-10-18
- Integration target：`main`
- Group Branch：`coordination/awop-10-18-cleanup`
- 起点Snapshot：C3-R4受入済みSnapshot
- 起点：C3-R4でInvite aggregate／transaction coreとは独立したMail delivery責務が確認され、Mail boundary整理候補として分離された。Transport境界のR5とはWrite Scopeを重複させない。
