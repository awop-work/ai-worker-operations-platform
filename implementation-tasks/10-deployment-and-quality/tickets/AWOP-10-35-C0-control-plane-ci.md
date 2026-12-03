# AWOP-10-35-C0: Control PlaneのCIビルド経路整理

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：AWOP-10-35、利用者指定計画のフェーズ1-A〜1-C
- 対応AC：該当なし（利用者依頼）
- 依存：なし。PR #154 Head `93ca4c4` を固定基点とする。

## 目的

Critical DB Gateに必要なDemo実行スクリプトを確保し、全Repositoryビルドを不要にしたまま既存検証を成立させる。

## Write Scope

所有Repositoryは `control-plane`。

- `.github/workflows/ci.yml`

## 対象

- [ ] PR #154の89件中1件のMODULE_NOT_FOUNDを既存fixtureから再現し、生成物の依存元を確認する。
- [ ] maintenanceの後に既存 `build:repository-remaining:compiled` を実行してDemo CLIを確保する。alias toolを再ビルドせず再利用し、テスト全体の再コンパイルを追加しない。
- [ ] `npm run check` は既にPrisma生成と各Repository emitをまとめているため変更しない。専用compiler新設やfixtureのsource実行化は今回行わない。

## 対象外

テストの削除・skip化、DBテスト対象・Gate起動条件変更、製品動作・Schema・認可・Protocol変更、package／tsconfig／fixture変更、外部変更操作。

## 受け入れ条件

- [x] 古いdistのない状態で、Critical Gateに必要なDB resetとDemo CLIが起動可能になる。Demo回帰テストを除外しない。
- [x] 型検査・通常checkの対象とCritical DB Gateの19ファイル、実DB条件、失敗時停止・cleanupを維持する。
- [x] 変更したビルド経路を計測し、19ファイルの実DB Gateが専用使い捨てDBでfail／skipなしに成功する。未実行やskipでは完了としない。

## 検証

- [ ] 変更前の不足を再現し、変更後のCleanビルドで両CLIを確認する。
- [ ] 変更対象の型検査・Lint・既存テスト、`npm run check`、`git diff --check`。
- [ ] Critical DB Gateの既存テストを専用DBで実行する。環境・承認が不足する場合は不足点を報告し、Mockやskipで代替しない。

## 実装メモ

失敗Run `39708169496`、Job `119594939834` はDB reset用ビルド成功後、Demo fixtureが `dist/repository-remaining/scripts/demo/create-demo-project.js` を起動した時点で失敗。89件中88 pass、1 fail、0 skip。公開APIやDBロジックの不具合とは未判定。

元計画1-Bは「`npm run check` 内の重複したTS/Prismaビルド・型検査・テスト収集を調査し、同一Jobのコンパイル結果を再利用する」。既存checkはPrisma一回とemit後の各:runを使っており、独立noEmitの追加は不要と確認した。今回の修正は同じJobの既存alias toolを再利用し、compiled CLIを検証する範囲を維持する一ファイル修正へ限定する。専用compilerの追加は実測に基づく後続判断とする。

## Node.js24.22.1更新後の検証継続

実装変更と必要な局所・全体検証はCoordinatorが実行済み。[最終検証](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C0/20261022T153542Z-coordinator-node24-final-validation.md)を参照。現在の継続はWorkerが現在SourceのSHA・CI差分・安全Guardの一致を実際に検査するverify作業であり、実装方針の調査やレビューのやり直しではない。受入条件は維持し、成功済みの同一SnapshotのTest・Build・DB・Native検証は繰り返さない。

現在Source SHA-256: 7dafa0fcb3d6516c39bcb1225bac13d9ce7acec0ef5b39c40ea075c2c19e8b23。元のWrite Scopeは実装段階の記録として残す。検証継続のWrite Scopeは空で、Node更新差分を含む現在の製品Sourceは変更しない。

## 2026-10-23の受入記録

実装・Node.js24.22.1での局所検証・現在Sourceとの一致確認は完了。最新のverify報告は共通CLIでREPORTED、正式受入は保留。過去のCHANGES_REQUESTEDは旧試行の履歴として残す。

2026-10-23に[Prisma生成を含む正確な2コマンド](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C0/20261023T043100Z-coordinator-exact-preparation.md)、両CLIの実起動、実際のTAP guardの否定例・Node失敗伝播を補足し、[独立Sourceレビュー](../../summaries/2026-10/23/20261023T042900Z-control-plane-ci-final-review-20261023-slot-1-attempt-01.md)も修正要求なしで受入した。Jevの現在Source・既存検証対応の評価はSATISFIEDかつ閾値以上。差分限定と安全条件保持の2評価はSATISFIEDだが閾値未満のままで、追加確認候補も低確度だった。具体的な未実施必須検証や実装不具合は特定されていない。点数を上げる目的で成功済みSuiteの反復や条件の弱化は行わない。独立した他Scopeの作業を停止させない。

## 現在の突合で使う直接Evidence

[構造化実行記録・現Source・Workflow全文比較の対応](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35-C0/20261023T040314Z-coordinator-evidence-correspondence.md)を確認する。実行済みの検証の帰属を保ち、追加のSource修正や成功済みSuiteの反復は行わない。

## 2026-11-18の受け入れ

現行差分、受け入れ条件、検証結果と独立レビューを照合し、Coordinator が受け入れた。[Coordinatorの現行受け入れ記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261118T080535Z-coordinator-acceptance.md)

旧19ファイルの記録は当時のC0に対応する。後続の登録整理後は現行22ファイルをCIと同じDBリセット経路で実行し、108件成功、失敗・スキップ0件を確認した。
