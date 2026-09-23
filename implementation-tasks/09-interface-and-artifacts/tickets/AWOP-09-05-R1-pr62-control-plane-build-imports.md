# AWOP-09-05-R1: PR #62 Control Plane Build import解決

- 状態：IN_PROGRESS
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

- [ ] PR #62のNext Buildが上記相対`.js` importを解決する
- [ ] 既存のRegular checksが成功する
- [ ] Foundation／Workflow／Product Database Gateを含むPR #62 required CIが成功する
- [ ] 既存の業務挙動、公開Contract、DB／認可境界を変更しない

## 検証

- [ ] `npm run build:web:compiled`または`npm run check`のBuild段階
- [ ] `git diff --check`
- [ ] 修正後PR #62のSelf-hosted CI全Job
