# test-case-audit2-cp-other-serving-boundaries-1-small-1 実行Summary

- Task: test-case-audit2-cp-other-serving-boundaries-1-small-1
- Worker: slot-3
- Attempt: 6ab038cd-537d-4779-ae64-966519302e23
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:46:06.396Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f を読み取り専用で照合した。22宣言のうち18件は現行の製品境界または永続データの移行を検証するため残すと判定した。4件は製品入力または具体的な代替テストとの照合が不足しており未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short: HEADは指定コミットと一致。作業ツリーに変更は表示されなかった。
- 読み取り専用のソース、要件、テスト、CI設定の照合: CASE|tests/integration/awop-01-04-version-guard.test.ts|285|未判定|同一versionの競合で一方だけ更新できるかを検査するが、Project更新SQLはテスト専用adapterである。実製品adapterの競合を検査する近接DBテストとの代替可能性の照合が不足|tests/integration/awop-01-04-version-guard.test.ts:158、tests/integration/awop-01-04-version-guard.test.ts:212、src/control-server/persistence/version-guard.ts:94、src/control-server/persistence/request-repository.ts:418
- CASE: CASE|tests/integration/awop-01-04-version-guard.test.ts|320|未判定|古い・未来・存在しないversionを同じ競合として扱い更新日時を変えないことを検査するが、実製品adapterで同じ故障を検出する代替の照合が不足|tests/integration/awop-01-04-version-guard.test.ts:320、src/control-server/persistence/version-guard.ts:121、tests/integration/awop-03-01-request-persistence.test.ts:256
- CASE: CASE|tests/integration/awop-01-06-prop-correlation.test.ts|22|残す|認可後のRequest作成でサーバー生成の相関IDが内部へ渡らない、または公開応答へ漏れる回帰を検出する。近接ケースは公開Request IDの所有を検査し、内部相関IDの受け渡しとは異なる|tests/integration/awop-01-06-prop-correlation.test.ts:49、src/app/api/projects/[projectId]/requests/route-implementation.ts:785、tests/integration/awop-03-01-request-api/in-memory-api.test.ts:144
- CASE: CASE|tests/integration/awop-01-06-prop-correlation.test.ts|78|未判定|未知フィールド付き内部相関contextを拒否し副作用を防ぐ検査だが、現行呼出元からこの不正形状が到達し得るか、境界で別途検査済みかの照合が不足|tests/integration/awop-01-06-prop-correlation.test.ts:87、src/control-server/request/request-api.ts:545、src/control-server/request/request-plan-control.ts:1625、src/app/api/projects/[projectId]/requests/route-implementation.ts:785
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts|23|残す|有効な招待の受諾でCode消費とMembership作成が成立し、再使用が拒否されることをDBまで検査する。失敗すると参加不能または招待の再利用につながる|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:41、spec/requirements/02-project-access.md:54、spec/requirements/02-project-access.md:56、src/app/api/invites/[token]/accept/route-implementation.ts:142
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts|89|残す|発行後にAdmin権限が失効した招待の受諾を拒否し、CodeとMembershipを変更しないことを検査する|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:106、spec/requirements/02-project-access.md:58、src/app/api/invites/[token]/accept/route-implementation.ts:142
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts|144|残す|受諾Auditの失敗時に招待、確認コード、Membershipを一括で戻すことを検査する。部分更新なら再試行不能や監査されない参加が生じる|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:161、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:177、src/control-server/invite/invite-lifecycle.ts:545
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts|194|残す|同じ招待の同時受諾で成功を一件に制限し、MembershipとCodeの状態を検査する。逐次リプレイの23行とは競合条件が異なる|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:213、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:23、spec/requirements/02-project-access.md:54
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts|254|残す|期限と現在時刻が等しいToken、および別Projectの操作を拒否する境界を検査する。誤ると期限切れ招待の利用やProject境界越えにつながる|tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:275、tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:286、spec/requirements/02-project-access.md:58
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts|20|未判定|適用済みmigrationとtoken列の不在・hash列の存在を検査するが、58行の保存値検査やschema／migrationの他の検証で代替できるか、現行migration互換の範囲を照合できていない|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:24、tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:88、spec/requirements/02-project-access.md:61
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts|58|残す|未登録メールへの発行、Tokenのハッシュ保存、および未参加者への最小応答をDBとRouteで検査する。失敗すると招待不能または情報漏えいが生じる|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:69、tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:88、spec/requirements/02-project-access.md:53、spec/requirements/02-project-access.md:60、spec/requirements/02-project-access.md:61
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts|112|残す|同一メールへの再発行で旧Tokenを失効し、新招待の取消し後もToken Readを拒否する。失敗すると取り消した招待が使える|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:128、tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:167、spec/requirements/02-project-access.md:59
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts|192|残す|招待拒否でDB状態をDECLINEDにし、再送を拒否してAuditを重複させない。受諾ケースとは異なる状態遷移である|tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:209、tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:223、spec/requirements/02-project-access.md:55、src/app/api/invites/[token]/decline/route-implementation.ts:125
- CASE: CASE|tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts|27|残す|process所有runtimeから公開Token Readへの依存注入が切れると有効な招待を読めない。58行のRoute factory検査はこのruntime接続を通らない|tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts:70、tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts:87、tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:95、src/app/api/invites/[token]/route-implementation.ts:159
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|578|残す|既存Repositoryの多様な旧識別子を正規化して一意indexを設置するmigrationを検査する。失敗すると既存データの識別や所有判定が壊れる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:589、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:613、spec/requirements/02-project-access.md:42
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|672|残す|Project作成時のRepository登録とAuditの原子性、およびAudit失敗時のrollbackをDBで検査する。失敗すると部分作成や監査欠落が生じる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:672、tests/integration/awop-02-10-project-creation-production.test.ts:1
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|800|残す|別Projectから同一Repositoryの別表記を同時登録する際に所有権が一つに限定されることをDBで検査する。失敗するとサービス全体の所有境界が崩れる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:800、src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1128、spec/requirements/02-project-access.md:42
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|917|残す|実行中TaskとBindingがあるRepositoryの解除拒否、解除後の履歴保持と再登録を検査する。失敗すると利用中Repositoryの解除や履歴喪失が生じる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:936、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:974、spec/requirements/02-project-access.md:123
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|1044|残す|Restore Generation変更後の古い登録・解除を拒否し、対象Projectごとに拒否Auditを残す。失敗すると復元前の操作で現行状態を変更できる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1068、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1109、src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:1128
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|1160|残す|旧データの異表記が同一Identityに衝突するmigrationで部分書込みせず失敗することを検査する。578行の成功移行とは故障条件が異なる|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1176、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1191、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:578、spec/requirements/02-project-access.md:42
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|1223|残す|Settings DELETEからDBの解除、Audit、履歴保持までを接続して検査する。917行はrepositoryを直接呼び、HTTP経路を検査しない|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1233、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1247、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:917、src/app/api/projects/[projectId]/settings/route-implementation.ts:463
- CASE: CASE|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts|1260|残す|Settings POSTのBranch確認失敗時にDB登録と成功Auditを行わず、成功時に検証済みBranchとCommitを保存する。外部応答はスタブであり実GitHub接続は検査しない|tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1270、tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts:1294、src/app/api/projects/[projectId]/settings/route-implementation.ts:414、src/app/api/projects/[projectId]/settings/route-implementation.ts:434

## Findings

- 報告（未検証）: DBケースは実行条件付きであり、skipを成功とは扱えない。受諾ケースとRepository ownershipはCIのcritical database gateに明示され、後者はfoundation gateにも指定されている（.github/workflows/ci.yml:68、.github/workflows/ci.yml:81、.github/workflows/ci.yml:94、.github/actions/run-foundation-database-gates/action.yml:19）。
- 報告（未検証）: 残す判定は、それぞれの宣言が検出する故障を保持すべきという判断であり、当該テストがproduction composition全体や実外部サービスを検証するという意味ではない。

## Follow-up

- 未判定の4宣言について、version guardの実adapterを通る競合・拒否ケース、内部correlation contextの現行入力経路、Invite migrationの具体的な代替検査を追加照合する。
