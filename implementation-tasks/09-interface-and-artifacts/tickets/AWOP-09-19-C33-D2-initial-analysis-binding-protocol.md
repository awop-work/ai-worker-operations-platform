# AWOP-09-19-C33-D2: 初期解析CommandのRepository Binding識別子

- 状態：DONE
- 優先度：P1
- 見積もり：1人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8
- 親：AWOP-09-19-C33
- 依存：AWOP-09-19-C25、AWOP-09-19-C33-D0
- 所有Repository：`awop-protocol`

## 目的

Runnerが解析Commandを、その時点でControl Planeが許可したRepository Runner BindingのLocal登録だけに対応付けられるようにする。

## Write Scope

- `runner-api/runner-protocol-contract.ts`の初期解析Command契約
- `tests/runner-protocol-contract.test.ts`のCommand Parse／Serialize／比較Test

## 対象

- [x] Taskなし初期解析CommandにServerが確認したRepository Runner Binding IDを伝える
- [x] 旧形式の扱いを明示し、ID欠落・不正・再送時の不一致を安全側に判定できる
- [x] Local Path・Source Code・CredentialをCommandへ追加しない

## 受け入れ条件

- [x] 別のRepository Runner Binding IDを持つCommandを同一解析として受け入れない
- [x] Parse／SerializeとVersion／互換境界のTest、Typecheck、`git diff --check`が成功する

## 対象外

- Control Plane発行、Runner Local登録・解決、DB変更

## 実装メモ

現行Commandの`analysisBindingId`は解析の冪等性IDであり、Repository Runner Binding IDと別に発行される。C33-D1 attempt-02で両IDの同一視は修正したが、Server側でBindingが差し替わり古いLocal登録だけ残る時、現行Commandから古さを判定できない。公開Protocolの変更なのでVersion／既存の受信者を確認し、必要最小限の契約を追加する。

## Coordinator Acceptance（attempt-01）

CommandとResultに`repositoryRunnerBindingId`を独立した必須識別子として追加し、Wire Versionを2へ上げた。v1とID欠落を拒否し、同じ解析Binding IDでRepository Runner Bindingが変わる再送と、CommandとResultのID不一致を拒否するTestを確認した。Path・Source本文・Credential・Task IDは追加していない。WorkerのTypecheck、Protocol Test 58件、Pack Dry Run、差分検査が成功。Control Plane D3とRunner D1がv2へ更新されるまでは統合受入としない。

既存Protocol PR #8は既にMerge済みでBranchも削除済みだったため、最新main `52d491d`へ同じ2 Pathの差分を載せ直したCommit `65cda4d`を新規BranchへPushし、[Protocol PR #9](https://github.com/awop-work/awop-protocol/pull/9)を作成した。新しいmain上の`npm test`は68件成功し、PR差分も2 Pathのみ。CIは作成時点でpending。
