# AWOP-09-19-C5: Project自動化設定の保存と操作API

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：5人日
- 対応要件：[04](../../../requirements/04-workflow.md) 7.7、[09](../../../requirements/09-interface-and-artifacts.md) 14.2
- 親：AWOP-09-19
- 依存：AWOP-09-18-C4
- 所有Repository：`awop-control-plane`

## 目的

Project設定の自動Commit・自動Push・Draft PRを保存・表示し、Finalizerが同じ正本から設定を読む境界を用意する。実行経路への接続はC11で行う。

## Write Scope

- `src/app/api/projects/[projectId]/settings/`
- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/persistence/project-settings-update-repository.ts`
- `src/control-server/persistence/project-repository.ts`（Project作成時の初期値のみ）
- `src/auth/server-bootstrap.ts`（設定Routeの本番DIのみ）
- `src/control-server/workflow/finalizer/`（設定値の読取配線のみ）
- `prisma/schema.prisma`
- `prisma/migrations/00000000000046_awop_09_19_c5_automation_settings/`
- `tests/unit/awop-09-19-c5-automation-settings-api.test.ts`
- `tests/unit/awop-09-04-c1-i2-human-gate-browser-composition.test.ts`（本番設定RouteのDI期待値更新のみ）
- `tests/unit/awop-04-09-d0-finalizer-commit-command.test.ts`（既定値から正本設定への期待値更新のみ）
- `tests/unit/awop-04-10-d0-finalizer-push-pr-sequencing.test.ts`（既定値から正本設定への期待値更新のみ）
- `tests/integration/awop-09-19-c5-automation-settings-api.test.ts`
- `tsconfig.control-plane-tests.json`（当該Integration TestのCompile対象追加のみ）
- `.github/actions/run-product-database-gates/action.yml`（当該Integration TestのDB Gate追加のみ）

## 対象

- [ ] Project単位の3つの独立したBoolean設定を永続化し、通常ProjectはOFF、Demo ProjectはONで作成時に初期化する
- [ ] 読取APIは現在値とVersionを返し、Project Adminの更新APIで1項目ずつON/OFFを保存する
- [ ] 認可、CSRF、Project境界、楽観的Version競合、Auditを守る
- [ ] Finalizer向け読取境界が表示APIと同じ正本を参照し、未設定・取得失敗時は自動操作を許可しない

## 対象外

- WebのToggle（C9）、Runnerの個人情報、Finalizer本番実行経路への接続（C11）、Finalizerの実行順序変更

## 受け入れ条件

- [ ] AdminのON/OFFが再読込後も保持され、Member／Viewerは更新できない
- [ ] 通常／Demoの初期値、3項目の独立性、競合、監査、安全側の失敗が確認できる
- [ ] 既存Projectの設定読取とFinalizer向け読取境界に矛盾を作らない

## 検証

- [ ] DB・Route・権限・CSRF・競合Test、Typecheck、Lint、`git diff --check`
