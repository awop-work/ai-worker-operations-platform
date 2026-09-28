# AWOP-09-19-C34: 未割当Human GateのBrowser Projection

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[07](../../../requirements/07-conflict-and-gates.md) 12.4、[09](../../../requirements/09-interface-and-artifacts.md) 14.1
- 対応AC：AWOP-09-19-C4、AWOP-09-19-C7
- 親：AWOP-09-19
- 依存：AWOP-09-19-C4、AWOP-09-19-C7
- 所有Repository：`awop-control-plane`

## 目的

現承認者がHuman Gateを未割当にした後も、そのGateをBrowser APIから取得・再割当できるようにする。

## Write Scope

- `src/app/api/projects/[projectId]/human-gates/route-serialization.ts`
- `tests/unit/awop-09-19-c34-human-gate-unassigned-projection.test.ts`
- `tests/integration/awop-09-19-c34-human-gate-unassigned-projection.test.ts`
- `tsconfig.control-plane-tests.json`（上記Integration Testの標準Compile登録のみ）
- `.github/actions/run-product-database-gates/action.yml`（上記専用DB Gate登録のみ）

## 対象

- [ ] `currentApproverId: null` と担当変更履歴の `targetApproverId: null` を安全なBrowser Projectionとして返す
- [ ] 未割当化後の詳細／一覧取得と、Project Adminによる再割当の実Route経路を通す
- [ ] 旧承認者の判断拒否、Project境界、Version競合、Auditを維持する

## 対象外

- Webの担当変更Request契約変更。Webは `targetApproverId: null` を送る既存契約を維持する
- 割当済みGateへのProject Adminによる強制再割当
- Human Gateの判断権限・永続化・履歴モデルの変更

## 受け入れ条件

- [ ] 未割当化のPOST応答に `currentApproverId: null` と履歴の `targetApproverId: null` が含まれる
- [ ] 同じGateの詳細／一覧GETが成功し、未割当状態を維持する
- [ ] Project Adminの再割当後に新承認者へ表示され、旧承認者の判断は拒否される
- [ ] Project越境、古いVersion、未割当中の不正な判断を拒否する
- [ ] production compositionのRoute Integration Testと対象Unit Test、Typecheck、Lint、`git diff --check`を通す

## 検証

- [ ] Unit／Route／Integration Test、Typecheck、Lint、差分検査
- [ ] 必要な専用DB Gateを実行し、未実施なら未確認として記録する

## Coordinator Review（attempt-02）

Projectionのnullable修正とUnit 2件は確認した。追加Integration Testは標準Compile／DB Gate未登録。Coordinatorが専用loopback `awop_test`で直接実行したところ、Fixture cleanupがappend-only `audit_events`へ`deleteMany`を行い失敗した。実DB成功と標準Gate接続までIN_PROGRESSを維持する。

## Coordinator Review（attempt-03）

専用Schema cleanupと標準Compile／Product DB Gate登録を確認した。WorkerのTypecheck、対象Lint、Build、Unit 2件、差分検査は成功。Coordinatorが専用loopback `awop_test`で実DB Integration 1件を再実行し、未割当化、一覧取得、旧承認者拒否、管理者の再割当、古いVersion拒否、Audit記録を通過した。Worker報告が`partial`のため、完了Reportを受け取り直す。

## Coordinator Review（attempt-04）

完了Reportを回収した。C34の5ファイルだけを`48617be`に分離してCommitし、専用DB Integration 1件、Unit 2件、Typecheck、Lint、Build、差分検査の成功を確認した。未割当後の一覧・詳細、管理者の再割当、旧承認者拒否、Version競合、Auditの受け入れ条件を満たす。
