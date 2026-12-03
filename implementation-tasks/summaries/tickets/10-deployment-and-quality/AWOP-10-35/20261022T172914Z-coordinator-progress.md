# CI改善とProtocol分離の進捗

利用者指定の2026-10-22実行計画に沿って、CIの局所改善とProtocolの契約分離を実装した。別作業のNode.js24.22.1対応を保持し、更新完了後のSnapshotで検証した。Commit、Push、PR投稿、Merge、公開、Deployは行っていない。

## 保存した変更

- Control Plane: PR #154のHead `93ca4c4`を基点とし、Critical DB準備でmaintenanceの直後に既存remaining:compiledを追加。Demo CLI不足を修正した。対象19ファイル・Job・起動条件・DB隔離／reset・Jiti・TAP guardは維持。
- Runner: 基点`7ca261c`から通常CIの独立Typecheck Stepだけを削除。他のStepと順序、production／Native Build、C2／Integration、未署名DMG検証を維持。
- Protocol CI: 基点`f438ece`から独立Typecheck Stepだけを削除。Test内のstrict Build、全Test、pack、公開入口を維持。差分は別Worktreeの`refactor/ci-optimization-20261022`に保持。
- Protocol Source: `refactor/protocol-contract-boundaries-20261022`で登録とFinalizerを責務ごとの2モジュールへ移動。既存集約ファイルの公開名・Wire・Version・Error・alias・検証／freeze／直列化順序は維持。状態／結果を一律に分ける変更は行っていない。

## Node.js24.22.1での結果

| 対象 | 結果 |
| --- | --- |
| Control Plane check | 成功。2185件中1935 pass、通常DB無効の既存skip250、fail0。型・Lint・Buildも終了0 |
| Critical DB | 19ファイル、89 pass、fail／skip／cancel／todo 0。新規の使い捨てDBで既存guardを実行 |
| Human Gate専用実DB | 専用schemaで1 pass、fail／skip／cancel／todo 0 |
| Runner Unit／C2 | Unitは945 passと既存の任意署名Fixture skip1。C2は1 pass、skip0 |
| Runner Integration | 最終全体実行243 pass、fail／skip／cancel／todo 0 |
| Runner配布 | production／macOS Native Build、未署名bundle、distribution、実DMG検証が成功 |
| Protocol | 189 pass、fail／skip0。70配布ファイルと全12公開入口を確認 |
| 新ProtocolのConsumer | 使い捨てコピーでControl Plane655、Runner160、Web91のproduction Source型検査と入口解決が成功。元依存pin・node_modulesは変更なし |

Runnerの最初の並行Integrationは2 fail・1 timeoutで、同じSourceの該当3件再実行と続く全243件が成功した。失敗記録は保持し、負荷との因果は断定していない。成功済みUnit・Native・DMGは繰り返さなかった。Protocolの独立した読み取り専用レビューは指摘なし。移動した本文と、集約に残した本文の同一性を別途確認した。

## 受入と残作業

AWOP-10-35-C2とAWOP-10-36は共通CLIで受入済み。AWOP-10-35-C0／C1は実装・ローカル検証・独立したSource一致の照合まで済んだが、Jevの条件別評価が閾値未満のため正式受入を保留している。Coordinatorはローカル動作検証の成功を確認した。Jevの低確度な追加確認候補から不足原因は特定できておらず、実装不具合の確証はない。状態はCHANGES_REQUESTEDとして記録した。

全計画の完了ではない。比較可能なHosted CIの改善率・CPU負荷、Runner cache整理、Webコンパイル統合、Control Plane／Runner／Web本体の後続整理は残る。Webは現行の2つのcompiler設定の違いがあるため、単純削除を行わなかった。署名・公証・Release公開と、ConsumerのRuntime Integration／Next生成型は今回の検証に含まない。

Control Planeの次の候補はCancel開始時の既存assertion再利用と、Request計画レビューの認可照合集約。RunnerではVM capabilityの所有者を保ったモジュール抽出と、Finalizerの既存結果分類の集約を候補とした。いずれも未実装。既存の不具合候補（ProtocolのanalysisMode、Plan再送の依存比較、Runnerの既定Finalizer配線／UNKNOWN復旧）は未再現で、純粋なRefactorへ混在させていない。Runner設計調査は計画／正式Ticket照合が未完のpartialとして収集した。

## 証拠

- [Baseline](20261022T134600Z-coordinator-baseline.md)
- [Control Plane検証](../AWOP-10-35-C0/20261022T153542Z-coordinator-node24-final-validation.md)
- [Human Gate検証](../AWOP-10-35-C0/20261022T172914Z-coordinator-human-gate-validation.md)
- [Runner検証](../AWOP-10-35-C1/20261022T160000Z-coordinator-node24-final-validation.md)
- [Protocol検証](../AWOP-10-36/20261022T152701Z-coordinator-node24-final-validation.md)
- [Control Plane次段調査](../../../2026-10/22/20261022T152249Z-state-refactor-design-20261022-slot-1-attempt-01.md)
- [Runner次段調査](../../../2026-10/22/20261022T152834Z-lifecycle-refactor-design-20261022-slot-1-attempt-01.md)
