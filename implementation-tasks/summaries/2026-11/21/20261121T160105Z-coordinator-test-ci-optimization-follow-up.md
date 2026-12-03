# AWOP テスト・CI軽量化の追検証

- Updated At: 2026-11-21T16:24:49Z
- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`, `runner`, `web`, `protocol`, `spec`

## 実行結果

[先行記録](20261121T010505Z-coordinator-test-ci-optimization.md)で保留したControl PlaneとRunnerの検証を継続した。

| 対象 | 確認結果 |
| --- | --- |
| Control Plane #165 | テスト用Prismaトランザクションに20秒の上限を設定。ローカルのResult continuationは11件成功。GitHubの通常チェックとCritical DBも成功。 [CI](https://github.com/awop-work/awop-control-plane/actions/runs/44870249764) |
| Control Plane #166 | テスト後片付けのトランザクション切れが後続失敗を起こしていたため、該当処理に20秒の上限を設定。ローカルの対象25件、GitHubの通常チェックとCritical DBが成功。 [CI](https://github.com/awop-work/awop-control-plane/actions/runs/44867247820) |
| Control Plane #160 手動 | 検証専用コミット `128a5a2` で通常チェック、Foundation 40件、Workflow 53件、Product 78件、Request Intake 185件が成功。DBの失敗・skipは0件。Productの33ファイルは同じ組み合わせでローカルでも成功した。 [手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/44919600728) |
| Control Plane #160 通常 | テストのエラー解釈を現行契約に合わせ、Finalizerのテスト用IDを専用スキーマ内の連番へ変更。対象実DBは成功。初回はGitプロセス終了確認1件で停止し、同じコミット `5175838` の単独確認と第2試行の通常チェック・Critical DBが成功。 [第2試行](https://github.com/awop-work/awop-control-plane/actions/runs/44919936498/attempts/2) |
| Control Plane Request Intake | 計画g045の1件を統合した `4d2753a` で、ローカルの専用DBコマンド `pr-integration-database` が9スイート184件成功、失敗・skip 0。変更前は185件。Intake本体は150件から149件。対象のテストビルド、ESLint、差分確認とGitHubの通常チェック・Critical DBが成功。 [#168](https://github.com/awop-work/awop-control-plane/pull/168) |
| Runner | 実CPU制限の計測を共有し、Swiftのモジュールキャッシュをジョブ内で共有した。各テストは別の実行ファイルと作業先を使用。#65と#66はCPU境界のテストファイルを先に単独実行し、Unitの既存115ファイルを維持した。 |
| AWOP-07-10 | 親子受領の回帰を別作業で修正し、実DB39件と修正前の否定ケース失敗を確認して受け入れた。専用手動CIはこの修正を含む検証ブランチで実行した。 [ローカル検証](../../tickets/07-conflict-and-gates/AWOP-07-10/20261121T062513Z-coordinator-waiting-fence-validation.md) |

## 主な変更Path

- Control Planeは `tests/integration/request-intake-conversation.test.ts`、`tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts`、`tests/integration/baseline-analysis-api/taskless-correlation.integration.test.ts`、`tests/integration/awop-04-13-result-continuation.test.ts`、`tests/integration/awop-06-09-project-fair-admission/admission-transaction.test.ts`。
- Runnerは `.github/workflows/ci.yml`、`package.json`、`tests/fixtures/run-unit-tests.ts`、`tests/unit/awop-05-08-runner-boundary-composition.test.ts` とSwiftテスト4ファイル。共通修正は `30f6242`、`2e4afb5`、`050db1f`、#66の単独テスト起動は `b7e9084`。

## 検証

- Runner #58〜#68の11件すべてで、Unit、Integration、ビルド、未署名配布検証が成功。#66の初回はIntegration 262件中のDMG取り外し1件で停止し、同じSHAの単独テストと第2試行が成功。 [#66の第2試行](https://github.com/awop-work/awop-runner/actions/runs/44919681946/attempts/2)
- Control Plane #159〜#168の各PRは最新コミットで通常チェックとCritical DBが成功。#168の手動専用ジョブはPRで起動しない既存条件どおりskip。 [#168のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44923663671)
- Web #54・#55とProtocol #21は通常CIが成功。Docs #257の `validate` と#258の `validate`・`plan` が成功。#258の `build` は変更範囲によりskip。Docs #259はCIの起動対象外で、`npm run local:test` の24件が成功した。
- 先行実績の純減89件にg045の1件を加え、5リポジトリの27 PRで固有ケースが90件純減。Control Plane 41件、Runner 39件、Web 4件、Protocol 3件、Docs 3件。AWOP-07-10の回帰テストは別作業のため、この数には算入しない。

## Findings

- Runnerの成功11ジョブは5分29秒〜12分14秒で、暫定目標8分以内は6件。成功した試行の占有の合計は86分9秒。直列Integrationは3分22秒〜7分27秒で、各ジョブの最長区間だった。別の差分を測った値のため、短縮率には使わない。
- Control Plane #159の通常チェックは10分46秒で暫定目標10分を超えた。#160第2試行は通常チェック5分28秒、Critical DB 3分32秒、合計占有9分。通常チェック開始から両方の終了までは10分9秒で、ジョブ間の待ちは1分9秒だった。通常チェック内で最長だった既存の検証ステップは4分50秒。 [#160の第2試行](https://github.com/awop-work/awop-control-plane/actions/runs/44919936498/attempts/2)
- Control Plane #168は通常チェック4分48秒、Critical DB 3分11秒、合計占有7分59秒。通常CIのrun作成から両方の終了までは8分5秒。開始前とジョブ間の待ちは各3秒。 [#168のCI](https://github.com/awop-work/awop-control-plane/actions/runs/44923663671)
- Control Planeの手動CIは、最初のジョブ開始から最後の専用ゲート終了まで25分47秒、成功した5ジョブの占有合計は50分20秒。グループ別のビルドはFoundation 3分3秒、Workflow 1分35秒、Product 3分10秒。Request Intakeの全体ビルドは6分34秒。 [手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/44919600728)
- Web 2分30秒とProtocol 57秒の前回実測は暫定目標内。CIの並列化は容量条件を確認できなかったため見送った。DocsのPR共通検証は同じ125ケースの起動を2回から1回にした。
- Control Planeの手動CIは、最初のジョブ開始から最後の専用ゲート終了まで25分47秒、成功した5ジョブの占有合計は50分20秒。グループ別のビルドはFoundation 3分3秒、Workflow 1分35秒、Product 3分10秒。Request Intakeの全体ビルドは6分34秒。 [手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/44919600728)

## Follow-up

- 条件付き候補102件のうち12件を維持した。Control Planeの5件では旧Execution入力の形状差、CLI代替テストの通常CIでの起動有無、Protocolのバージョンと秘密値の変異条件を考慮した。Runnerの5件は隔離Git fixtureの運用文書の参照を維持した。Webの2件は公開APIエラー変換とリンクのアクセシブルラベルを個別に観測する。計画で別に保留した代替不在の5件も維持した。
- Runnerの追加native準備8候補は、Swiftの最適化フラグやテスト先が異なるため維持した。通常実行の重複登録はControl Planeで53件、Webで36件を解消した。
- #160の手動Productゲートが成功した検証コミットにはAWOP-07-10の親子受領修正が入っている。製品修正は元の作業ブランチでローカル検証済みの未コミット差分で、検証専用ブランチにはPRがない。Productゲートを同じ条件で運用するには製品修正の取り込みが必要。
- 軽量化の27 PRはレビュー待ち。
