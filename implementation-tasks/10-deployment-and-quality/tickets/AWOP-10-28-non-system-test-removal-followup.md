# AWOP-10-28: 製品システム要件外テストの削除追補

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：なし（開発用Test衛生）
- 対応AC：なし（Repository衛生・CI整理）
- 依存：AWOP-13-12、AWOP-10-13、AWOP-10-15-P1、AWOP-10-16、AWOP-10-19

## 目的

前回の要件照合で、製品の機能・安全性・永続化・受け入れシナリオを検証せず、開発用Coordinator／Worker、Skill評価、Repository保守だけを検証するTestが残っていることを確認した。これらのTestと専用の実行配線を、製品システムの検証対象から削除する。既存の製品要件に対応するTestは削除しない。

## 対象

- 中央仕様Repositoryの`tests/agents/`配下に残るAgent／Coordinator運用Testを削除する
- 中央仕様Repositoryの`tests/skill-evals/`配下にある隔離Fixture向けのSkill評価Test、Fixture生成・Replay補助、記録出力を削除する
- 上記削除に伴う中央RepositoryのTest専用script、tsconfig、不要な型依存、lockfileの整合を最小限更新する
- `awop-control-plane`の`tests/unit/rewrite-import-aliases.test.ts`と、そのTest専用のbuild／実行参照を削除する
- 各子TicketのSummaryへ削除一覧、残置理由、要件外である根拠、Validation、未確認事項を記録する

## 対象外

- `requirements/`、ADR／Decision、正式Ticket規約、`.agents/coordination/`、`.agents/skills/`の変更
- `scripts/agents/`、`scripts/quality/rewrite-import-aliases.ts`など、削除対象Testが検証していた実装の削除
- `awop-control-plane`の状態機械Harness、DB並行性、Prisma Schema／Migration／Persistence Test
- `awop-protocol`、`awop-runner`、`awop-web`の要件・Contract・Security・実行Lifecycleに対応するTest
- Product Source、公開API、Schema、Migration、外部接続、依存Packageの機能変更
- `dist/`など生成物の手動削除、Mainへの変更、Commit／Push

## 受け入れ条件

- [x] 中央RepositoryのAgent／Skill評価Testと、その専用の実行設定・scriptに稼働中の直接参照が残っていない
- [x] Control Planeのimport alias専用TestとそのTest実行参照が残っていない
- [x] Agent実装、import alias書換え実装、Skill本文、製品Runtime Sourceは残っている
- [x] 要件・AC・Security・Persistence・DB／Migration・Protocol／Runner／Webの製品Testを削除していない
- [x] 削除後も残置したRepository／Agentのbuild・check・typecheckおよびControl Planeのimport alias buildが壊れていない（aggregateの差分外既存Failureは切り分け済み）
- [x] 子TicketのWrite Scope外に変更がなく、各Summaryに削除／残置分類とValidationがある
- [x] Coordinatorが両子Ticketの実差分、Acceptance Criteria、局所Validation、`git diff --check`を確認している

## 検証

- [x] 削除対象Path・Test名の稼働中参照検索（履歴・Summary・Ticket記録は除外して判定）
- [x] 中央Repositoryの`npm run check:agents`と`npm run agents -- --help`
- [x] 中央Repositoryの残置Agent tooling typecheck／build
- [x] Control Planeのimport alias build、typecheck、既存Test入口の確認（aggregateは721 passed、差分外既存Failure 8件、131 skipped）
- [x] 各Runtime RepositoryにAWOP-10-28由来の変更がないことを確認（Runner／Protocol／Webのtracked差分はAWOP-10-29の子Ticketに限定）
- [x] `git diff --check`
- [x] 統合Snapshotでの必要なRepository-wide回帰確認（削除差分由来のFailureなし、既存Failureは所有範囲へ切り分け）

## 子チケット

| 子 | Repository | 内容 | 人日 | 状態 |
| --- | --- | --- | ---: | --- |
| [AWOP-10-28-C0](./AWOP-10-28-C0-repository-test-wiring-removal.md) | spec | Agent／Skill評価Testと専用実行配線の削除 | 1 | DONE |
| [AWOP-10-28-C1](./AWOP-10-28-C1-import-alias-test-removal.md) | control-plane | import alias専用TestとTest実行参照の削除 | 1 | DONE |

## Coordinator実行記録

- Group：AWOP-10-28
- Integration target：`main`
- Group Branch：`coordination/awop-implementation-maintainability-20260914`
- 所有者：Coordinator
- Base commit：`81615b6275ea33c0648c6dc0cabd5ddc6de171b2`
- 子Task：C0、C1をRepository境界で非重複Dispatchする

## Coordinator受入Evidence

- C1：Report回収後、`awop-control-plane`の`package.json`、`tsconfig.import-alias-tool.json`、`tests/unit/rewrite-import-aliases.test.ts`だけの差分を確認した。alias実装／build／typecheckは成功し、全体TestはRuntime依存配置とprotocol解決の既存環境不備で未完了として親統合Gateへ引き継いだ。
- C0：Attempt 3のReportとSummaryを回収し、中央RepositoryのAgent／Skill評価Test 15件、専用script／tsconfig、Agent tooling CIの削除・整理とValidation成功を確認した。`AWOP-10-28-C0`をDONEとして受入済み。
- 親Gateの初期検証ではcontrol-plane Runtime worktreeの依存配置、protocol解決、Prisma client生成の書込み前提が未成立で、統合`npm test`を完走できなかった。後続のCoordinator検証でNode 24.18.0、Runtime依存、専用`awop_test`を再構成し、C1のalias build／typecheck、C0のaggregate Test入口、専用DB対象Testを再確認した。
- Coordinator最終確認として、専用`awop_test`のMap Migration 4/4とInvite Adapter 3/3が成功した。Persistenceの2件とaggregateの8件は今回の削除差分外の既存Failureとして単体／aggregateで再現され、削除対象の直接参照・製品Source・Runtime Sourceに由来するFailureは確認されなかった。C0／C1の子Ticketと統合差分を確認し、AWOP-10-28をDONEとした。

## 実装メモ

削除理由はTestの行数、名前、ファイル数ではなく、前回の要件照合と正式Ticketの対応範囲で判定する。`AWOP-13-12`で既に削除したTestを再度対象にせず、`AWOP-10-19`で保持された製品保証Testも削除しない。判断できないTestは削除せず、Summaryの未確認事項へ記録する。
