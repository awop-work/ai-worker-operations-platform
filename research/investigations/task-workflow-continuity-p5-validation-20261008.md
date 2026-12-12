# AWOP-04-13-V1: P5後の局所継続検証

正常Plan受理と、別Admin割当後の本人受領・重複防止を確認した。残る4工程ケースは検証継続中であり、Task作成からDONEまでの成立は未確認。Ticket状態・受入・SessionはCoordinatorが所有する。

## 変更範囲と検証境界

指定されたProvider Fixture、専用結合Test、Runner process Fixture、このReport、独立distを変更した。Planでは公開P5 parserでImpactを検証し、そのEvidenceを承認済みContractの参照と照合して重複除去する。未承認Evidenceや参照不足は拒否する。

`localProcessTest`を明示した専用ケースでは、固定Node executableと専用Task worktreeを使い、実child processから結果を返す。既存のresource gateは有効のまま使用する。Provider permissionのsnapshot・gate・monitor、OS boundaryとstop capabilityは局所Test用doubleである。これらはProductionの隔離能力・実Providerの実行許可・実AIの動作を証明しない。既存ProductionのDISABLED判定は変更していない。

初期Mapは指定された局所setupであり、通常Map入口や実AIによるMap提供の証明には含めない。安全停止、失敗、未到達を成功やDONEへ読み替えない。

## 保持Artifact

CPの固定P5 Artifactを基礎に、今回のFixture・専用Testだけを独立Snapshotへ反映する。公開Protocol、Requester、Task runtimeも保持Artifactを使い、編集中の製品Sourceを混ぜない。Consumer受入まで成果物を保持する。

| Artifact | manifest SHA-256 |
| --- | --- |
| CP固定P5 `dist/continuity-v1-p5-artifact` | `51cf4320755554565ba0106112bdd1db9e0bd983bc268785a90bc93e6442a028` |
| Requester `dist/continuity-intake-p5-artifact/runtime` | `bd2f48bf77641450c3a2be1492cc874e0cba16ad80f7858237ab9b6f6605583c` |
| Task runtime `dist/continuity-r1-impact-artifact` | `b547dd2cd6cd063ce9b747985b4b4b52eb931e5edbc3033c1243c2554e6c91af` |
| C7受入反映 `dist/continuity-v1-local-process-artifact/attempt-06` | `95e4656f8d6e8a320e7caa4365a37b890284b7af031e14463df6e75e9180869b` |

C7反映はCoordinatorが受入した`src/control-server/persistence/task-assignee-repository.js`の1 fileだけを固定Snapshotへ重ねた。対象moduleのSHA-256は`c81fb1ae470d3c0229906de5c18ccc1a61d86bc57355b2b574109ffd1e8a339d`。ペイン5はC1／C5／C6／R3の製品Sourceを編集していない。

## 検証結果

| ケース | 現在の結果 |
| --- | --- |
| 正常Plan受理とAdmission前提 | 1 pass／0 fail／0 skip。Result SUCCEEDED、ACK ACCEPTED、PLANNED Impact 3件、Queue 1件、NO_CONFLICT 1件、Execution 0件を確認 |
| 別Admin割当後の本人受領・重複防止 | C7受入Snapshotで1 pass／0 fail／0 skip。集計はattempt-06の`receipt-db-result.json`に保持 |
| Explore完了 | 最終結果は未検証 |
| ImplementationからDONE | 最終結果は未検証 |
| 独立Validation失敗の拒否 | 最終結果は未検証 |
| Remote未確認の拒否 | 最終結果は未検証 |

公開PlanとEvidence整合の非DB検証は2 pass／0 fail／0 skip。成功済みの正常Plan検証は保持し、同じSnapshotで反復していない。

DB検証では送信先をloopbackの`awop_test`に限定し、元の開発DBとの分離を確認する。毎回ランダムな所有schemaだけを作成し、Migration後に単一Test concurrencyで実行する。検証後は所有schemaをDROPし、不存在を照合する。本人受領の成功実行もMigration・cleanupともに成功した。秘密値、Raw Error、SQLは表示・記録しない。

## 実process失敗の修正と次の確認

attempt-08は正常Plan・本人受領・Execution STARTを通過したが、IMPLEMENTATION childが`NOT_TIMED_OUT / EXIT_NONZERO / READ_FAILED`で失敗した。非DBの最小再現により、JSON transportでstringになったLeaseの`expiresAt`をProvider FixtureがそのままDate必須のdomain validatorへ渡していたことを確認した。

FixtureでこのfieldだけDateへ再構成し、既存validatorでcommand全体を検証するよう修正した。正規入力によるgreeting変更成功、不正期限の拒否、期限切れLeaseの拒否を非DBで確認した。限定レビュー、対象eslint、差分チェックも通過した。WorkflowのWire形式と製品ガードは変更していない。

修正反映Artifactのattempt-09を準備中。残る4ケースの最終DB結果と使用manifestは、その実行後に追記する。局所Testの完了をV1全体・通常Map入口・実AIのDONEとは扱わない。Commit／Push、Ticket状態、Session、他者schemaは変更していない。
