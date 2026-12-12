# AWOP-10-36: Runner登録・Finalizer契約の責務分離

> 2026-10-23の配置訂正：利用者の「exportだけを残したファイルを作らない」という指示により、登録の実装は既存の`runner-protocol-contract.ts`へ戻し、追加した`runner-registration-contract.ts`を削除した。以下の完了記録は初回実装時の履歴である。Finalizerの専用ownerと全公開契約は維持し、訂正後の190 Test・公開入口・clean package確認と受入は[最終Summary](../../summaries/tickets/10-deployment-and-quality/AWOP-10-35/20261023T101833Z-coordinator-refactoring-matrix.md#protocolの配置訂正2026-10-23)に記録した。

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：利用者指定 `awop-refactoring-ci-optimization-plan.md`（2026-10-22）フェーズ2、`requirements/05-local-runner.md` のRunner登録、`requirements/09-interface-and-artifacts.md` の操作再送、`requirements/13-decisions.md` のFinalizer順序、`detailed-design/architecture/system-architecture.md` §2
- 対応AC：該当なし（公開動作を変更しない利用者依頼）
- 依存：AWOP-10-35-C2の局所CI改善は受入済み。新しいProtocol VersionやConsumer移行を前提としない。

## 目的

公開入口とWire形式を保ち、Runner登録とFinalizerの型・入力検証・配送契約を変更理由ごとに読めるようにする。

## Write Scope

所有Repositoryは `protocol`。

- `runner-api/runner-protocol-contract.ts`
- 新規 `runner-api/runner-registration-contract.ts`
- 新規 `runner-api/runner-finalizer-contract.ts`

## 対象

- [x] 元ファイルの登録契約（基点30〜195行）と、そのprivate helperを登録モジュールへ移す。
- [x] Finalizer操作・claim・配送契約（基点208〜1184行）、そのprivate helperと直接aliasをFinalizerモジュールへ移す。
- [x] 元ファイルは既存の公開名を再exportし、Availability・初期解析・会話・CLI状態／結果を保持する。
- [x] 移動前後の公開値・型・alias参照、既存Testと配布物の解決を確認する。

## 対象外

公開名・Package exports・Version・Wire形式・許容入力・エラー・正規化・freeze・直列化の変更。Consumer依存pinの更新。状態／結果の汎用化、新barrel、class、factory、互換fallback。初期解析analysisModeの検証漏れ候補の修正。CI差分・他Repository Sourceの変更。Commit・Push・PR・Merge・Deploy。

## 受け入れ条件

- [x] 既存1＋新規2のSource変更で登録／Finalizerの所有者が明確になり、parse／validateの全処理とprivate helperがそれぞれ一か所にある。新モジュールは元集約ファイルをimportせず、循環やRuntime Repositoryへの逆依存を作らない。
- [x] package root、runner-api、legacy runner-protocol-contractの全公開値・型・Versionを維持する。Errorのconstructor／name／code、直接aliasの参照同一性、検証順序・catch範囲・許容／拒否・freeze・JSON生成順序を維持する。
- [x] 最終Snapshotの型検査・既存Protocol Test・Package検証が成功し、配布される新JS／宣言と既存入口を解決できる。影響するConsumerの型互換性を使い捨て作業コピーで確認し、元Repository・依存・node_modulesを変更しない。
- [x] ファイル全体、代表的な正常／不正／stale／再送経路、不要になったimports／旧定義を確認し、実測していないCI改善は主張しない。

## 検証

- [x] 移動前後のSource宣言／関数本体と公開export一覧を照合する。既存189件が移動対象の挙動を検証するため、実装の写しになるTestは追加しない。
- [x] `npm test`（strict／noEmitOnError付きBuildを含む）、`npm pack --dry-run`、公開入口の値／型／aliasと配布ファイルを確認する。独立noEmitの重複実行は不要。
- [x] 可能なConsumer型検査は、固定されたSource Snapshotと今回の配布内容を一時的な依存解決へ接続して行う。Borrowしたnode_modulesや元依存pinを書き換えず、未実行Consumerを実証済みとしない。
- [x] `git diff --check`。

## 実装メモ

GroupはAWOP-10-36、Branchは `refactor/protocol-contract-boundaries-20261022`、Baseは `f438ecee2a4c303a49b51d36d91e5fccf145451b`。CIの受入差分は別Worktreeの `refactor/ci-optimization-20261022` に保持する。CoordinatorがSource全文を読んだSpecialistのReportを受け入れ、既存の入口と代表箇所を照合した。

登録はCredential応答、Finalizerは検証済み対象・Git操作結果・配送Bindingが変更理由となる。残る状態／結果は契約固有の意味を持つため今回一律に分けない。既存のMap同期Phase 1例外、安全条件、認可、永続化の所有者を変更しない。

## 完了記録

Node.js24.22.1で全189 Test、70配布File、12公開入口、3 Consumer型検査が成功。全体Source比較と独立レビューで振る舞い保持を確認し、共通CLIの全4条件の評価とCoordinator受入を完了。[検証記録](../../summaries/tickets/10-deployment-and-quality/AWOP-10-36/20261022T152701Z-coordinator-node24-final-validation.md)を参照。Hosted CIの短縮率、ConsumerのRuntime Integration、公開は対象外・未確認。Commit・Pushなし。
