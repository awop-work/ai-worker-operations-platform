# AWOP-09-02-R2: PR #12 Runner C2 required CI Gate

- 状態：DONE
- 優先度：P0
- 見積もり：1人日
- 対応要件：`requirements/05-local-runner.md` 8.4、8.6、`requirements/09-interface-and-artifacts.md` 15.1
- 対応AC：AWOP-09-02-C2のGit結果通知喪失Reconcile Test
- 関連親チケット：AWOP-09-02
- 依存：AWOP-09-02-C2

## 元PR Snapshot

- Repository：`awop-runner`
- Base：`e8faf23710acacf6e4c8a3a81febcc97529bddd6`
- Source branch：`coordination/awop-09-02`
- Review対象Head：`ca200df3bfc1f358be45ac5f3d381ef0fc5b5596`
- Review：Runner PR #12、Review ID `5183979890`

## レビュー判定

| 指摘 | 分類 | 仕様根拠 | 対応 |
| --- | --- | --- | --- |
| C2 Integration Testがrequired CIで実行されない | 必須修正（CIのみ） | AWOP-09-02-C2の検証条件 | 既存Integration Testをrequired CIで非skip実行する |

機能差分にはblocking defectを認めない。Application Sourceの挙動は変更せず、CI Gateだけを追補する。

## 目的

既存のGit結果通知喪失Reconcile Integration TestをRunner PR #12のrequired CIへ接続し、対象シナリオが実行されずにmerge可能となる状態をなくす。

## 対象

- [x] 既存C2 Integration TestをCIで明示実行する
- [x] MATCHED時の元Operation Result再送と`NOTIFIED`更新を非skipで検査する
- [x] UNCONFIRMED／MISMATCHED時にGit外部操作とTask receiptを再開しない否定系を非skipで検査する
- [x] TAP等の機械判定でtests／passを確認し、fail／cancel／skip／todoを0に固定する

## 対象外

- Runner Application Source、Operation Journal、Reconnect挙動、Transport契約
- `package.json`へのTicket ID依存script追加
- Control Plane、Protocol、仕様RepositoryのTicket状態

## 受け入れ条件

- [x] PR CIが`tests/integration/awop-09-02-git-notification-reconcile.test.ts`のcompiled testを1件以上実行する
- [x] CIでfail／cancel／skip／todoが0であることを検査する
- [x] 既存Unit Test、Typecheck、Build、distribution validationを維持する
- [x] Application Source差分を追加しない

## Write Scope

- `.github/workflows/ci.yml`

既存Integration Testの不足が判明した場合はTestまたはSourceを変更せず、具体的な不足を`partial` Reportで返す。

## Validation

- `npm run typecheck`
- `npm test`
- `tsc -p tsconfig.test.json`後のC2 compiled Integration Test直接実行
- `git diff --check`
- Repository全体回帰は更新後のRunner PR #12 CIを正本とする

## Coordinator Acceptance（2026-09-12、Attempt 1）

Worker Report、実差分、Ticket Scope、局所Validationを突合した。変更は`.github/workflows/ci.yml`だけで、既存C2 compiled Integration Testを明示実行し、TAPのtests／pass一致とfail／cancelled／skipped／todo 0をfail-closedに検査する。Application Source、Test、`package.json`には変更がない。

`npm run typecheck`、Unit 265件、C2 Integration 1件、`git diff --check`が成功した。commit `bf11aedd9f66535df450bb647cb04d5a830541f6`をRunner PR #12へpushし、更新後CI run `34657591085`でC2 Gateを含む全stepの成功を確認した。
