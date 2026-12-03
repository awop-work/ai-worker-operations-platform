# audit-outbox-selection-and-ack-dec03 実行Summary

- Task: audit-outbox-selection-and-ack-dec03
- Worker: slot-1
- Attempt: 01399524-bb23-4608-bf02-6262f2066ba6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T15:18:45.280Z

## 実行結果

固定版の通常命令候補選択と受領更新を静的に照合し、既存比較を確認した。候補条件と旧ACKの分岐は列挙できたが、全条件の製品経路での実効差は確定していない。ファイル変更や比較の再実行は行っていない。

## 変更Path

- なし

## 検証

- 26d9455:src/control-server/persistence/command-outbox/command-outbox-delivery.ts:200–315 と 81a55d6:crates/awop-control-plane/src/runner_task_command_claim.rs:89–120,218–260,282–343 の読取: claim候補は両版とも created_at、sequence、command_id の昇順、最大32件、FOR UPDATE SKIP LOCKED。PENDINGまたは sent_at が現在時刻−30秒以下のSENTが対象で、境界を含む。旧はrunner・session・generationとExecutionを照合し、SAFETY laneを除外する。取得後、行欠落、対象外status、認可拒否、version/status条件付き更新の件数不一致は次候補へ進む。不正ID、再読取の識別子不一致、更新後にSENT・sent_atが期待値と一致しない場合は不変条件違反。Rustは候補をロック後、lease観測不成立を飛ばし、広告命令の復元失敗はUnavailable、project_idとcommand_idでSENT更新する。Rustは通常候補より先に取消し用STOPを別トランザクションで探索し、直列化競合は最大3回試す。旧の更新競合時の次候補処理とRustの行ロック・直列化再試行を同一の並行スケジュールで比較した証拠は未確認。
- 26d9455:src/control-server/persistence/command-outbox/command-outbox-delivery.ts:320–376、command-outbox-repository-mapping.ts:163–183、command-result-repository.ts:318–384 の読取: acknowledgeResultは行欠落を拒否し、ACKNOWLEDGEDかつacknowledgedAtありならそのまま返す。その他はsentAtありのSENTだけを受け、現在時刻がsentAtより前なら拒否する。versionとSENTを条件にACK更新し、競合負けでは再読取が時刻付きACKなら成功、それ以外は不変条件違反。更新成功後も再読取してACKと時刻を検査する。マッピングはsentAt < createdAt、sentAtなしのacknowledgedAt、acknowledgedAt < sentAt、PENDINGに配送時刻あり、SENTにsentAtなしを拒否する。結果の新規保存と同一結果の再送の両方でACKを呼ぶ。claim時に現在時刻がcreatedAtより前なら、旧版は更新後の再読取で不変条件違反となる。
- 81a55d6:crates/awop-control-plane/src/runner_task_liveness.rs:157–235、runner_task_plain_result.rs:101–199、runner_task_stop_results.rs:273–334 の読取: 通常RESULTは分岐後にplain_resultへ入り、SENTまたはACKNOWLEDGEDを要求する。同一保存結果はそのまま成功し、新規結果は保存するが、この関数には命令のACK更新がない。停止結果は新規保存時にSENTならACKへ更新し、既存の一致結果は更新前に成功する。これらのSQLには旧ACKと同じsentAtとの時刻逆行検査やversion条件付き更新・再読取は見当たらない。ただしDB制約と全RESULT分岐をここでは照合しておらず、時刻逆行や不整合行の最終的なHTTP応答・永続状態は未確定。
- spec:docs/migrations/rust/2026-11-30-parity/map-domain-comparisons.md:31、command-claim-scope.tsv、workflow-verification.tsv、workflow-result-replay-http.tsv の読取: 既存比較は状態・時刻の28条件で候補判定一致、正規受領とWorkflow発行のRepository 1件・2件で両版の公開結果と保存状態が一致と記録する。Workflow結果では旧ACKに対しRustがSENTを残した実測がある。同一結果再送は両版204のケースがある一方、保存済み結果の元命令を未配信にしたケースは旧204・Rust409と記録されている。これらの既知差はfindingsに重複掲載しない。

## Findings

- 報告（未検証）: 候補SQLの適用位置に未解決の差がある。旧command-outbox-delivery.ts:206–228はSAFETY laneのみを除き32件を取得するのに対し、Rust runner_task_command_claim.rs:103–114はRepositoryがちょうど1件の行だけをJOINし、__awop_queueキーを持つ行をすべて除いてから32件に制限する。そのため、先頭32件に旧側では後続の認可・復元で不適格となる行が多数ある場合、Rust側では33件目以降が候補に入る可能性がある。単一命令・Repository件数別の既存比較だけでは、この複数候補の順位への影響を判定できない。

## Follow-up

- 全条件の実効差の判定には、旧製品経路での候補後のpayload復元・失敗時の継続方法、両版のDB制約、および通常RESULTの全分岐と後続処理の固定版根拠が必要。特に32件をまたぐ不適格候補、非SAFETYの__awop_queue、時刻逆行、不整合行、同時更新の既存比較結果が必要。
- 新たなDB・環境を使わずに完結するには、上記条件に対応する既存の比較資料または対象を絞った追加読取範囲の提示が必要。
