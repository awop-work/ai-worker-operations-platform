# AWOP-09-05-R1: PR #62 Control Plane Build import解決

- 状態：DONE
- 種別：PR CI追補
- 優先度：P1
- 見積もり：1人日
- 対応要件：なし（既存AWOP-09-05実装のBuild互換性）
- 親チケット：AWOP-09-05
- 依存：AWOP-09-05-C0-I1、AWOP-09-05-C1-I1〜I3、AWOP-09-05-C2-I1、AWOP-09-05-C2
- 所有Repository：`awop-control-plane`

## Write Scope

- `next.config.ts`：既存Control Plane SourceのNodeNext `.js`相対importをNext Buildで解決する既存`resolveAlias`への最小追加だけ

既存Sourceの業務ロジック、API／DTO、認証・認可、DB／Schema／Migration、Test、Package、Lockfile、CI Workflow、Ticket status、README、`EXECUTION_ORDER.md`、mainは変更しない。新しい互換LayerやModule、import変換器、依存Packageは追加しない。

## 目的

Control Plane PR #62のSelf-hosted CIで発生したNext Buildの相対`.js` import解決失敗を、既存のNext設定内の解決表へ最小修正し、PRのrequired CIを成功させる。

## CI失敗Evidence

- Control Plane PR #62のCI run `35690439447`で、Repository／Foundation DB／Workflow DB／Product DB Gateは成功した。
- Regular checksの`next build`で、`src/control-server/persistence/map-change-approval-reader.ts`の`./task-impact-workflow-repository.js`と、`src/control-server/task-assignment/implementation-done-fact-repository.ts`の`./task-state-repository.js`を解決できず失敗した。
- `check` jobはRegular checks失敗を集約して失敗した。RunnerやDatabase Gateの失敗ではない。

## 受け入れ条件

- [x] PR #62のNext Buildが上記相対`.js` importを解決する
- [x] 既存のRegular checksが成功する
- [x] 最終Headの現行required CI（`check`と`Critical database gates`）が成功する。旧Foundation／Workflow／Product matrixはskipと記録する
- [x] R1の変更で既存の業務挙動、公開Contract、DB／認可境界を変更しない

## 検証

- [x] 最終Headの`npm run check`に含まれるNext Build段階
- [x] `git diff --check`
- [x] 修正後PR #62の現行required Self-hosted CI Job

## Coordinator受入記録（2026-09-23）

- PR #62は最終Head `757c820fb78a1b155ae05f53c89ac06b7967fa5d`でmerge済み。R1に関係する変更は`next.config.ts`の既存`resolveAlias`追加のみで、上記2件を含む相対`.js` import解決表が最終Headにも残っている。
- 同HeadのSelf-hosted CI run `35844382969`は`check`（Regular checksとNext Buildを含む）および`Critical database gates`が成功し、Critical DB Testは22 passed／0 failed／0 skipped。旧Foundation／Workflow／Product matrixは最終runでskipされており、実行済みとは扱わない。
- Worker attempt-05の`completed` Reportと実差分、受入条件、検証結果を照合し、追加実装なしで`_accept AWOP-09-05-R1`を実行した。
