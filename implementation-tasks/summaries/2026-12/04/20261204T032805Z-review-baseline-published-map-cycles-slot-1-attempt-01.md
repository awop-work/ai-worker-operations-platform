# review-baseline-published-map-cycles 実行Summary

- Task: review-baseline-published-map-cycles
- Worker: slot-1
- Attempt: f4791230-9906-49d8-87e6-4f83a41eac2a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-04T03:28:05.310Z

## 実行結果

旧 26d9455 の Baseline 確定は、現在の各 Repository Code Graph の parent／merge 関係を組み合わせたグラフを検証してから Map を保存する。現行 Rust は自己参照を拒否するが複数 Node の循環を検査せず、別 Repository の循環を carry-forward できる。最小の修正は、既存 snapshot の読込時に Version 単位で同じ複合グラフ検証を追加すること。

## 変更Path

- なし

## 検証

- git show 26d9455 と指定範囲の静的なソース・要件・テスト確認: 完了。契約に従い、テスト、サービス起動、DB 操作、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観測事実: 旧 26d9455 の src/control-server/persistence/baseline-draft-map-snapshot.ts:242 の orderedSnapshotNodes は active／visited を使う DFS で parentNodeId と mergeTargetNodeId の両方を依存辺としてたどり、循環または Version 内にない参照を invariant failure にする。同ファイル:269-372 は Project の CURRENT Repository Code Graph ごとに Node を読み、この関数を実行する。baseline-draft-map-transaction.ts:142 は Map の作成や更新に先立ってこれを呼び出し、baseline-draft-repository-transaction.ts:223-239 の confirm transaction から到達する。Draft 更新はその前に同一 transaction 内で行われるため、失敗時は確定されない。
- 報告（未検証）: 観測事実: 旧 map-constraints/nodes.ts:257-258 と project-map-read-model-mapping.ts:818-824 は parent と merge を別々に循環検査する。一方、上記 Baseline publication の DFS は両辺を組み合わせるため、例えば A の parent が B、B の merge target が A という混合循環も拒否する。Baseline の旧挙動を再現するには、別々の検査だけでは不十分。
- 報告（未検証）: 観測事実: crates/awop-control-plane/src/baseline_map_publish.rs:34-80 の snapshots は CURRENT Version と Repository の整合、Node の所属、自己参照を検査するが、複数 Node の parent／merge 循環と参照先の同一 Version membership を検査しない。同ファイル:117-135,154-166,461-465 は他 Repository の Node 関係をそのままコピーする。baseline_draft_edit.rs:347-369,374-411 は Draft、Map、履歴、Audit を同一 transaction で扱う。
- 報告（未検証）: 提案: baseline_map_publish.rs の snapshots で、旧実装と同じく各 CURRENT Repository Code Graph の全 membership を Project／Version 単位で読み、parent と merge の両方を同じ DFS でたどる。存在しない参照や循環を Failure::Unavailable として拒否し、既存の自己参照・Repository scope 検査を維持する。MapRoot 更新と carry-forward より前に検証する。旧実装は対象 Repository の既存 snapshot も検査するため、変更対象外だけに限定しない。
- 報告（未検証）: 再利用候補: crates/awop-control-plane/src/map_incremental_snapshot.rs:250-280 の visit は parent と merge の両辺を同じ active／done DFS でたどり、欠落参照と混合循環を拒否するため循環判定の意味は一致する。ただし AppliedNode と topological ordering に結び付いたローカル関数であり、そのまま呼べない。小さな共有 helper の抽出、または同等の狭い検証が必要。incremental 側はその直前に parent を再計算するため、関数全体を既存 snapshot の検証として流用しない。
- 報告（未検証）: 回帰と公開受入の提案: crates/awop-control-plane/tests/browser_auth_http.rs:6194 の二 Repository 確定 fixture を基点に、Repository A の既存 CURRENT Code Graph に parent の複数 Node 循環、merge の複数 Node 循環、および混合循環をそれぞれ用意し、未初期化 Repository B の submitted Draft を公開 CONFIRM API から確定する。各ケースで拒否と、MapRoot、旧 CURRENT Version・Node・Edge、B の Draft content／status／version、履歴・Audit・Evidence が確定前のままで、新 Version がないことを確認する。参照先欠落も同一 Version 検証の否定例に含める。
- 報告（未検証）: 正常系では非循環の parent／merge を含む A の snapshot が B 確定後に carry-forward され、Commit、digest、Node identity・関係、Edge が保持されること、B の Node が A に混入しないことを確認する。別 Project の循環が対象 Project の確定を妨げないことも確認する。既存 fixture は digest と Evidence の carry-forward を確認するが、Node 関係と循環を明示的には確認していない。R11 の carry-forward 要件は implementation-tasks/08-maps/tickets/AWOP-08-04-R11-pr78-multi-repository-version.md:39-40,53 にある。
- 報告（未検証）: 制約: 現行 Rust の snapshots は IMPACT も扱うが、旧コードで確認した複合 DFS の適用対象は Repository Code Graph。IMPACT に同じ制約を広げる根拠は今回確認できていない。公開エラーの完全な旧版互換は静的確認だけでは確定していない。

## Follow-up

- なし
