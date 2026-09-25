# AWOP-09-19-C11: Project自動化設定とFinalizer実行経路の接続

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-19-C5、AWOP-04-09、AWOP-04-10
- 所有Repository：`awop-control-plane`

## 目的

Project設定画面の三つのON／OFFが、FinalizerのCommit・Push・Draft PR実行判断に反映されるようにする。

## Write Scope

- `src/control-server/workflow/finalizer/`（既存Command契約と設定読取境界を使う実行経路）
- `src/auth/server-bootstrap.ts`（実行経路の本番DIが必要な場合のみ）
- `src/app/api/projects/[projectId]/`（既存のFinalizer操作入口に限る。新しいRouteが必要なら先にScopeを確定する）
- `tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts`
- `tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts`（DB／Runner境界を使う場合）

## 対象

- [ ] 本番のFinalizer操作入口を確認し、Commit・Push・Draft PRの各実行直前にC5のProject設定読取境界を使う
- [ ] ONは該当操作の自動実行を許し、OFFは自動実行を開始せず、Task Assigneeの手動操作を妨げない
- [ ] 後段だけONでも前段未完了を自動補完せず、既存の検証Snapshot、Operation ID、再送、Audit、安全停止を共通経路で守る
- [ ] 設定がない、読めない、またはProjectが一致しない場合は外部Git操作前に停止する

## 対象外

- 設定の保存API・画面Toggle（C5／C9）、Runner側Git processの新設、Force Push、自動Merge
- 本Ticketと無関係な汎用Workflow Engine

## 受け入れ条件

- [ ] 通常Projectの初期OFF、Demo Projectの初期ON、および保存後の各設定が本番の三操作判断に反映される
- [ ] OFFで自動操作は始まらず、適切な権限の手動操作は既存の安全検査を通る
- [ ] 設定取得失敗、前段未完了、古いSnapshot、Project越境では外部Git操作が起きない

## 検証

- [ ] 設定正本から本番実行入口までの接続Test、否定系、Typecheck、Lint、`git diff --check`
