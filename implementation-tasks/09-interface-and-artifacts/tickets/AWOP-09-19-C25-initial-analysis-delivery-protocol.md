# AWOP-09-19-C25: 初期解析のRunner配送Protocol契約

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.7〜13.8、13.11
- 対応AC：REQ-08-13.7、AWOP-09-19-C23、AWOP-09-19-C20
- 親：AWOP-09-19
- 依存：AWOP-09-19-C11-D0-R1、AWOP-09-19-C18
- 所有Repository：`awop-protocol`

## Dispatch準備

C11-D0-R1とC18はDONE。C23のControl Plane内`analysisBindingId`とProject／Repository／Runner／Actorの相関は実装済みcommit `6a47ea2`で固定され、ProtocolはTaskなし初期解析Commandと受領／失敗結果の公開契約を独立して定義できる。Protocol Group Branch `coordination/awop-09-19-ui-review-followup`に別のActive attemptはなく、対象ScopeはC23のControl Plane変更と重ならない。専用DB・外部接続は不要。Runner／Control Planeの実配送はC26／C27で受け入れる。

## 目的

Control PlaneからLocal RunnerへTaskなし初期解析を配送し、同じ`analysisBindingId`の受領・再送結果を安全に照合できる公開契約を定める。

## Write Scope

- `runner-api/runner-protocol-contract.ts`
- `runner-api/index.ts`
- `tests/runner-protocol-contract.test.ts`

## 対象

- [x] Version付きの初期解析Command、受領／安全停止Result、Parserを公開する
- [x] `analysisBindingId`をProject／Repository／Runner／解析担当者／基準Commit／基準Map Version・Root Version・Source Digest／有効期限へ結び付ける
- [x] 同一Bindingの再送・異なるPayload・結果照合の規則を定める

## 対象外

- Runnerの解析実行・永続Journal、Control PlaneのQueue／HTTP Route／DB
- Source Code本文、ローカル絶対Path、Credentialの配送
- 通常Task実行や既存Finalizer契約の変更

## 受け入れ条件

- [x] Task IDなしの初期解析Commandと、受領・重複受領・安全停止のResultを型とParserで識別できる
- [x] 未知Version／余分なField／不正ID／Project・Repository・Runner・Binding・基準Commit不一致を拒否する
- [x] 同じ`analysisBindingId`に異なるCommand内容を再利用できず、再送結果を元Commandへ照合できる
- [x] 初回Mapのnull Version／Digestと既存MapのVersion／Digestを区別し、基準Map Snapshotの変更を再送・Result照合で拒否する
- [x] Runner APIのPublic Exportから利用でき、既存Finalizer／Task契約を壊さない

## 検証

- [x] Protocol Contract Test、Typecheck、Build、`git diff --check`
- [x] 再送、Payload不一致、未知Field／Version、Project越境の否定系Test

## 実装メモ

既存のFinalizer claim／delivery契約とRunner TransportのSession Identityを参照する。初期解析は通常Taskを作らず、Repository読取とDraft提出だけを許す。公開Wire契約の最小Fieldと失敗Codeを固定し、実配送はC26／C27へ渡す。

## Coordinator Review

- attempt-01はWorkerのcompleted Reportを回収した。対象2 Path、Typecheck、Test 58件、Pack dry-run、差分checkの成功を報告する一方、通常の`awop-protocol` Group Branchは開始commit `5f52fe4`のままで、Reportにcommit SHAや外部Patch Artifactがない。Runtime Rootを実装Sourceの参照先にはしないため実差分と受入条件は未確認。Scope内の変更をGroup BranchにcommitしてSHAを再提出するよう依頼し、Ticketは`IN_PROGRESS`を維持する。
- attempt-02のcommit `736a90a2e69754d76ec9fcb759c2776e15ee764a` は報告どおり2 Path・546行追加で、公開Export、TaskなしCommand／Result、厳格Parser、Binding再送照合を確認した。C23の実委任入力には`baseMapVersionId`、`baseMapRootVersion`、`baseSourceDigest`があるが、C25のWire Identityにはなく、Runnerが同じ基準Map SnapshotへDraftを結び付けられない。初回nullと既存Versionの双方を表せるよう公開Contractと否定系Testを補い、再送／Result照合にも3値を含めるまで受け入れない。
- attempt-03のcommit `651408ca9fe36cf158be96b40db8e14d7984f318` は2 Pathに基準Map Snapshotの3値を追加した。初回nullと既存値をParserで検証し、同一Bindingの再送・Result照合がVersion／Root Version／Digestの変更を拒否するTestを確認。`runner-api/index.ts`の既存wildcard exportで公開され、既存Finalizer契約は変更なし。WorkerのProtocol Test 58件、Typecheck、Build、Pack dry-runとCoordinatorのcommit差分checkが成功したため、C25の全受入条件を確認した。
