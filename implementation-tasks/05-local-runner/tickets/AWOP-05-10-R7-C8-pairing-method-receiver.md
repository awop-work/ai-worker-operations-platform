# AWOP-05-10-R7-C8: Code発行APIのRepository receiver維持

- 状態：DONE
- Group Branch：coordination/awop-runner-download-20261001
- 親：AWOP-05-10-R7
- 所有Repository：awop-control-plane
- 優先度：P1
- 依存：AWOP-05-10-R7-C1（DONE）
- 見積もり：0.25人日

## 目的

C6の署名済みApp integrationが実RouteのCode発行で503。route.tsはconst issue = transport.registration.issuePairingCodeを取り出してissue(...)を呼ぶ。実PrismaRunnerRegistrationRepositoryのprototype methodはthis.pairingExchangeを使うためreceiverが失われる。Repositoryをreceiverとして呼ぶ最小修正と既存Unitの受信Object assertionだけを行う。認証/CSRF/body/署名/一回消費契約は変更しない。

## Write Scope

- `src/app/api/runner/v1/pairing-codes/route.ts`
- `tests/unit/awop-05-10-r7-pairing-codes.test.ts`

## 受け入れ条件

- [x] 実Repository methodのthisを維持してCode発行できる
- [x] 既存Unitの成功Caseでreceiver違反を検出し、対象Unit/型検査を確認
- [x] 最小差分を引渡し、実DB/署名済みApp GateはC6でCoordinatorが実行

## 制約

最新developは取り込み済み。依存のnode_modules更新はCoordinatorが担当。WorkerはGit操作/外部通信/実機/DB/署名を行わない。新Test file/大規模Mock/追加API不要。局所成功後に停止せずcompleted Reportで引き渡す。C6実機Gate未実行は本Ticketのcompletedを妨げない。

## Coordinator最終受入Evidence

実差分はRepository receiverを保持した呼出しと既存成功Caseのidentity assertionのみ。対象Unit 2/2、型検査、Lint、差分確認、最新developを含むProduction Buildが成功。通常Repositoryへ同じ2ファイルを統合済み。C6の実Route/署名済みApp Gateも2/2成功。
