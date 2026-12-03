# review-artifact-lifecycle-writers-dec02 実行Summary

- Task: review-artifact-lifecycle-writers-dec02
- Worker: slot-1
- Attempt: a0613928-0b92-43cd-ac3d-bd808ff345ab
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T09:35:12.821Z

## 実行結果

固定版の保存と回収の主要経路を照合した。既存試験は正常保存とDB失敗後の再起動回収を確認している一方、公開操作ごとの製品呼出元と条件付き差の網羅的な判定には至っていない。資料にない新規の製品移植漏れは確定できなかった。

## 変更Path

- なし

## 検証

- 固定commitのgit show・git grep、および指定された既存検証資料の読取: 実施。固定版26d9455と81a55d6を参照した。試験の再実行や環境変更は行っていない。

## Findings

- 報告（未検証）: 既存試験で確定した範囲: artifact-compensation.tsvでは正常時に両版ともHTTP 204、COMMITTED、Metadata 1件、本体あり、ARTIFACT_SHAREDを観測した。DB失敗時は旧版が409、COMPLETED、本体なしで応答した一方、Rustは503、STAGING、本体ありで応答し、worker再起動後にCOMPLETED、本体なし、削除予定・成功の監査を観測した。この差は既知であり、新規発見ではない。
- 報告（未検証）: 原典上の保存経路: 旧src/control-server/persistence/artifact-lifecycle/storage.tsはcreate、readMetadata、readBody、readを公開する。createはサイズ確認、STAGINGの永続化、Task・Executionの所属と容量の確認、暗号化本体の保存、Metadata作成、STAGINGのCOMMITTED化を行い、失敗時にcompensateCreateを呼ぶ。旧src/control-server/runner-transport/task-transport.ts:1653,1685では設定されたArtifact storageを使ってtransaction-bound repositoryを作り、create後の外側のトランザクション失敗も補償する。
- 報告（未検証）: Rustの対応経路: crates/awop-control-plane/src/runner_artifact_ingress.rs:265は認可と容量確認後にSTAGINGをコミットし、認証・認可を再確認して本体を書き、Metadata・共有監査・COMMITTEDを保存する。失敗時に旧版のような即時補償は呼ばず、crates/awop-control-plane/src/artifact_recovery.rs:12,145,164の再走査が回収する。再走査は現行Restore Generationと有効なProjectに限定され、STAGINGは1分経過後に対象となる。main.rs:175,327ではストレージと起動条件を満たす場合にworkerが起動する。
- 報告（未検証）: 旧persistence/artifact-lifecycle/persistence.tsはProject・Artifact・cleanup行のロック、Task・Executionの所属、Project容量、Metadataとcleanup行の読取・更新を提供する。Rustのrunner_artifact_ingress.rs:142,246とartifact_recovery.rs:72には容量、Projectロック、cleanup行の確認・更新があるが、全操作のロック順序、並行時の保存効果、Task・Execution所属判定の完全な同等性は未確認。
- 報告（未検証）: 旧cleanup-state.tsはcleanup状態の整合性検証、STAGING・補償用レコードの構築、削除監査の組立てを行う。Rust artifact_recovery.rs:110-198はMetadata照合、COMMITTED化、PENDING化、照合した本体の削除、COMPLETEDまたはDELETE_FAILEDと監査を実装する。旧recovery.ts:428とRust artifact_recovery.rs:130-142では、既存Metadataがcleanup記録と一致しない場合の状態更新が異なる可能性がある。ただし、その状態が旧製品呼出元とRust製品経路で発生する条件および保存効果は未確認であり、製品差としては確定していない。
- 報告（未検証）: 旧artifact-share-ingress.ts:1166,1190,1233にもcreateと補償を行う構成可能な入口があるが、固定版の製品compositionからの実行可能性とRust側の対応入口は未確定。旧readMetadata・readBody・read、およびcleanupのlist・retry・recoverの製品呼出元についても網羅的な確認が残る。Rust artifacts.rs:172には本体読取があるが、旧公開操作全体との同等性は確認できていない。
- 報告（未検証）: project-deletion-rows.mdの既存結果は、両版のProject削除で同じ71表を対象にすることと、task_decision_answersが残る場合の共通の外部キー違反を示す。その試験はDB部分に限られ、Artifact本体の削除効果を確定しない。

## Follow-up

- 旧artifact-share-ingressの製品compositionと旧read・cleanup公開操作の全呼出元を追跡し、Rustの対応入口と既存検証を操作別に確定する。
- cleanup記録とMetadataの不一致が製品経路で生じ得る条件を旧staging/recoveryとRust ingress/recoveryで照合し、必要なら専用DBで状態・監査・再走査結果を比較する。
