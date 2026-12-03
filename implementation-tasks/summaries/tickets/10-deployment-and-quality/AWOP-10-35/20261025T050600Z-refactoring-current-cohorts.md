# AWOP-10-35 局所整理の実装と残る検証

全体は未完了。以下は今回進んだ局所変更であり、残るclass／constructor・prototype模倣、複雑な判断、最終Sourceでの横断検証を完了扱いにしない。実行前の停止条件の変更は[限定確認手順の記録](../../../2026-10/25/20261025T045000Z-execution-assessment-confirmation.md)を参照。

## Coordinatorが差分と証拠を照合した変更

| 対象 | 変更 | 確認した検証と限界 |
| --- | --- | --- |
| Runner配布Verifier | 既存Verifierと2利用テストの3ファイルで、所有classを通常factoryへ移行 | 元／修正後のUnit各18件と選択したIntegration各1件成功。別のIntegration2件は選択対象外。Unitの不正plist経路は各1回のprocess試行を遮断し、実行0回。署名・公証・実配布の成功とはしない |
| ArtifactのCOMMITTED更新 | 補償処理を含む4か所の同一payloadを、既存staging ownerのtyped pure関数に集約 | 471 Source、3種のemit、4か所を戻した全文一致を照合。各phaseで41 Unit＋5 mock成功、62 public-operation trace一致。Date生成・getTime参照順、例外、transaction/dependency順を保持。新しい実DB検証はこれから |
| 予約状態の通常／復旧map | 両ownerの状態・Task・timestamp判定を、既存ownerの4状態predicateに集約 | 4ファイルの差分と全文逆変換、3つの1172ファイルsnapshotを照合。元の両式と新predicateは32組中7組を受理して一致。追加した公開境界ケースを含む同じ50 Unitが元／修正後で成功。既存の未使用import警告1件は同一。新しいR6/R7実DBはこれから |
| Runner scanner fixture | 4つの既存Unit suiteにあるキュー用class7件を局所factoryへ移行 | Coordinatorが3491点の封印済み入力・emit・logを再hashし、7method、可変counter、周囲の全statement、実Compilerの4closure、各phaseの27件成功を照合。Secret拒否・quarantine・retry・送信抑止の既存assertionを保持 |
| Specのmake verify | Protocol／Runnerのrecipe各1行だけを変更 | 元／修正後dryrunと全文の2行差、package／config6版、Node／Nativeコマンドの同一性を照合。Spec local:test 24件成功。Compiler呼出はSource上でProtocol2→1、Runner4→2。実時間・CPU短縮は未計測 |

成功済みの同一局所テストをCoordinatorが繰り返す代わりに、実差分、使用Source・emit・resolverと実行logの対応を確認した。別担当の同時変更はScopeごとに区別し、上書きしていない。

## 続行中と受入

Runnerの実行slot用fixture class2件は報告待ちから確認段階へ進んだ。Pairing交換処理のconstructor／prototype模倣、Runner Finalizer transportのError class、WebのCdpClientも同じ依頼範囲で続ける。各契約は範囲と受入条件を固定している。

Artifactと予約処理は、両修正を含むSourceの型検査と専用使い捨てDBで、storage／share／Project隔離、rollback／replay／CASを確認する。実行中の別ownerが検証対象の依存に含まれる場合は、その途中版を検証証拠に使わない。

ScannerとMakefileの局所結果はCoordinatorが確認済みだが、成果物に対するJevの評価が閾値未満で、Host上の正式受入は保留。実行前の限定確認を成果物受入へ流用していない。同じ根拠で評価を反復していない。

残るRunner fixture群、Control Planeのconstructor／prototype模倣と判断の整理、Protocolの公開互換性を含む扱い、最終Control Plane／Runner／Web／Protocolの必要GateとCI負荷比較は未完了。Commit、Push、PR、公開、Deployは行っていない。
