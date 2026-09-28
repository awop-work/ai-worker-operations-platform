# AWOP-09-19-C42: Control Plane統合Checkの回帰修正

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[03](../../../requirements/03-request-contract.md)、[07](../../../requirements/07-conflict-and-gates.md)、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C4、AWOP-09-19-C10、AWOP-09-19-C39-D6
- 所有Repository：`awop-control-plane`

## 目的

受入済み差分を合わせたControl Planeの標準`npm run check`を通し、既存のTask Plan・Human Gate Composition・Finalizer契約を維持する。

## Write Scope

- `tests/unit/awop-03-06-scope-inclusion.test.ts`
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`
- `tests/unit/awop-09-19-c11-finalizer-command-queue.test.ts`
- 原因が実装にある場合のみ、`src/control-server/persistence/task-plan-repository.ts`、`src/control-server/workflow/finalizer/`、Human Gate Browser Compositionの該当Fileを変更する前にCoordinatorへ報告する

## 対象

- [x] Task Planの必須Goal・Constraints・Non-goalsとTask個別概要の保存契約を両立させる
- [x] Human Gate Browser Compositionの実PortとTest期待値を一致させ、認可・境界を緩めない
- [x] Finalizer v2 CommandのQueue Testを現行Protocol契約で成立させ、冪等・競合・復元世代の否定系を維持する

## 受け入れ条件

- [x] 対象4失敗が解消し、`npm run check`の通常Test、Architecture、Lint、Typecheck、Buildが成功する
- [x] Testの期待値だけを緩めて実装欠陥を隠さず、必要なら専用DB Gateを再実行する
- [x] `git diff --check`が成功し、既存のC4／C8／C10／C34／C39-D2共有差分を保持する

## 実装メモ

Coordinatorは標準`npm run check`で最初に19失敗を確認した。`dist/c11-only`等の古い生成Testを削除せず一時退避した後、現行`dist/control-plane-tests`の通常Test 1420件で4失敗が再現した。対象はTask Plan保存境界の拒否期待1件、Human Gate Browser CompositionのPort一覧1件、Finalizer QueueのProtocol v2 Parse失敗2件。Worker環境で標準Checkの外部前提が不足する場合は局所Testを実行し、Coordinatorが同じ差分で全Checkを再実行する。

## Coordinator Review（attempt-01）

Reportの3 Test Pathと実差分を照合した。Task Planの必須Plan情報は引き続き拒否し、Task個別概要だけが任意で`null`となる現在の契約へTestを合わせた。Browser Compositionは実在する`repositoryRunnerBindings`を期待値へ加えた。Finalizer Queue TestはProtocol v2 Command／Resultを使い、冪等、競合、古い復元世代の否定系を保持した。Workerの対象16件と標準`npm run check`成功を確認。Coordinatorも同一SnapshotでArchitecture、Lint、Typecheckと通常Test 1420件（pass 1311、fail 0、DB Gate skip 109）を実行し、Buildは非秘密の`APP_BASE_URL=http://127.0.0.1:3000`を指定して成功した。DB対象の実装差分はなく、既存C4／C8／C10／C34／D2の専用Gate結果を維持する。`git diff --check`成功。
