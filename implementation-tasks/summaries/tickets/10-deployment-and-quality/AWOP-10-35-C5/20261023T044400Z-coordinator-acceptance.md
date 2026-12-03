# Installed VM capability所有者整理の受入

RunnerのVM capability発行・唯一のprivate WeakSet・Process親子観測・停止capability・3つのfactoryを `src/runtime/installed-vm-task-boundary.ts` へまとめた。既存Hostの公開型と2つのfactoryは同じ関数をre-exportする。Hostは構成factoryを直接利用し、呼出位置・Mainの起動停止順序は変えていない。

Coordinatorは型検査済みTypeScriptの比較Toolを実行し、抽出した全関数本体が元コードと一致することを確認した。差はboundaryOptionsの同値な型参照と構成factoryのexportだけ。型と唯一のregistry、Hostに残る37定義も一致し、Mainに変更はない。独立レビューも全Host・新Module・Testと21 Moduleのruntime依存を調べ、循環・逆Import・修正すべき欠陥なしと報告した。

Workerの実行Artifactを直接確認した。`npm run typecheck`、一度の `npm run test:compile`、明示したentrypoint・production-host・R10 OS-boundary／Host Unit・R10 ingress Integrationは成功した。対象30件すべてpass、fail／cancel／skip／todoは0件、対象Testの所要時間は27.642秒。Native Host fixtureのコンパイルも成功。旧公開factoryの同一性と、未発行・複製capabilityの拒否を公開入口から確認するassertionを追加した。

- 現HostのSHA-256: `f0469a8721316d2556913acb414ed3b017f0461f3268183d65a08c135034c508`
- 新Module: `ea804862959e0ef68e21b7415b44fcde7806fa2c4e2bd3f446a511d2098abe66`
- 更新Test: `f55119f6956e268ddb73f05283b5aacd6fdaeb118cb8fbec6f0404534579280c`
- 既存11ファイルのNode／C1／packaging等の差分Hashは変更前後で `8c257047b752e762063084b62cec242a55f8ac66af8f4b0fadda32695942ae76`。Coordinatorも再計算した。

`git diff --check` は成功。Jevは4条件をSATISFIED（0.77／0.77／0.89／0.77）と評価した。Coordinatorは[実行報告](./20261023T043809Z-slot-1-attempt-01.md)、実際の実行出力、現Sourceと[独立レビュー](../../../2026-10/23/20261023T044304Z-runner-vm-boundary-final-review-20261023-slot-1-attempt-01.md)を確認し、共通CLIでACCEPTEDとした。自動Summary保存エラーはない。

実Guest、署名・公証・正式Release、Hosted CI、Main全体と横断最終統合は未実行。既知の別Finalizer問題は変更していない。成功済み全体Suite・配布Buildは反復せず、Commit／Push／PR作成も行っていない。
