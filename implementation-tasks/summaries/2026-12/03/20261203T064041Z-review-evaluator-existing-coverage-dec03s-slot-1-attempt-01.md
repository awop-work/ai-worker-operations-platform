# review-evaluator-existing-coverage-dec03s 実行Summary

- Task: review-evaluator-existing-coverage-dec03s
- Worker: slot-1
- Attempt: 1d909ac5-6610-4828-94fe-52e7ab9a875d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T06:40:41.608Z

## 実行結果

既存記録から評価結果受付、再送、再計画の一部は確定候補として特定できた。一方、評価入力の独立検査と共通 scope の全利用元について、指定版同士の対応と比較条件を網羅する証拠は揃っていない。リポジトリの変更、実装、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show 26d9455 と git show 81a55d6 による指定ソースの読取、指定された比較記録の検索: 読取のみ実施。git は一時キャッシュを作成できない警告を出したが、指定したコミットのソースは取得できた。新規テストは実行していない。

## Findings

- 報告（未検証）: 【評価入力の公開検査】旧版 evaluator-input-contract.ts:599 の validateEvaluatorInputOutcome は入力を正規化して成功値または code/field を返し、同:709 の validateEvaluatorInput は同じ検査の失敗をメッセージ付き例外に変換する。Rust runner_workflow_evaluation.rs:75-99 は発行済み入力と返答の input を比較し、最上位 inputVersion、inputKind、task、acceptanceCriteria の省略を許すが、旧公開関数と同じ独立した入力検査や失敗表現とは確認できない。
- 報告（未検証）: 【8フィールドの記録】workflow-result-fields.tsv:64-68,73,79,103-104 では、評価結果に添付する projectId、repositoryId、baseCommitSha、contentIdentifier、execution、taskContractVersion、implementationResult の各省略は両版拒否、task と acceptanceCriteria の省略は両版受理。これは発行済み入力と結果受付の比較であり、旧公開検査への独立入力の等価性を証明しない。旧版:670-698 は projectId、repositoryId、baseCommitSha、contentIdentifier、task、execution、taskContractVersion、acceptanceCriteria と実装結果の変更範囲を相互照合する。
- 報告（未検証）: 【確定候補と差】workflow-result-shapes.md:24-30 は添付 validationResult 内部の省略24条件と別表記9条件を旧版受理・Rust拒否と記録する。旧版:640 は validationResult を正規化し、Rust runner_workflow_evaluation.rs:88-97 は発行値と JSON 比較する。元の実行版や作業ツリー識別子の変更は両版拒否。これらは記録された結果受付条件に限って確定候補であり、全フィールドの相互整合性の保証には広げられない。
- 報告（未検証）: 【再送】workflow-validation-evaluation-replay.tsv:6-11 では評価合格と人手判断の失敗は初回・再送とも両版204、分類なし失敗は両版409。比較された件数は再送で増えないが、成功時の元命令は旧 ACKNOWLEDGED、Rust SENT と異なる。Rust runner_task_workflow_replay.rs:261-267 は初回と同じ評価結果正規化を再利用する。別表記33条件のDBを伴う再送は既存記録から確定できない。
- 報告（未検証）: 【評価後の提案】workflow-result-shapes.md:43-56 は2,916条件で正規化結果と再計画提案が一致したと記録する。Rust runner_workflow_evaluation.rs:156-196 は INCONCLUSIVE を追加調査へ、FAIL の分類を実装修正または人手判断へ対応させ、分類なしは提案を作れない。これは記録された評価後再計画の確定候補で、共通 scope の全利用元の比較ではない。
- 報告（未検証）: 【scope 公開関数】旧 scope-inclusion.ts:268-306 の normalizeExecutionScope は空・過大・疎配列や不正な項目を拒否して整列する。同:1097-1115 の evaluateScopeInclusion は契約・計画・タスクの包含と禁止範囲などを理由付きで返し、同:1118-1133 の isScopeIncluded は included の真偽値、同:1136-1155 の assertScopeIncluded は不許可時に例外を返す。Rust runner_workflow_explore_result.rs:372 の followup_scope と、runner_workflow_scope_gate.rs:33-51、runner_workflow_implementation.rs:246-247 等は用途別の範囲検査を行うが、公開関数全体の一対一対応は未確認。
- 報告（未検証）: 【scope の利用元】現作業ツリーの直接呼出しは、実装・探索の command/result、evaluator input、探索結果受付、child-task proposal、scope-expansion proposal/resume、parent-task replan、task-plan persistence、request composition、child-task replan production state に分布する。これは現作業ツリーの検索結果であり、旧 26d9455 の全呼出しと Rust 81a55d6 の各対応先を確定した一覧ではない。
- 報告（未検証）: 【範囲変更提案】scope-expansion-builder-inputs.tsv:2-13 は旧版のみの条件表で、契約外・禁止範囲は REQUESTER_REAPPROVAL、現在範囲との重複は拒否などを示す。Rust との比較結果として扱えない。workflow-result-shapes.md:127-129 は契約内・契約外の停止提案のHTTP・保存比較を記録するが、部分継続や禁止範囲など表の全条件をカバーしない。

## Follow-up

- 旧 26d9455 の全 scope 呼出しを列挙し、Rust 81a55d6 の対応箇所と、各比較表の具体的な行を対応付ける必要がある。
- 最小の不足例として、正常評価入力から execution.version の片側だけを変更、validationResult.resultId のみを省略、changedFiles を契約禁止範囲に置く各条件を、独立検査と発行・受付の両経路で比較する必要がある。
- scope について、同一 repository の親 src と子 src/a、兄弟 src2、禁止範囲 src/private、空配列を使い、正規化・理由付き結果・真偽値・例外と各製品利用経路の結果を比較する必要がある。
- 再送について、既存の別表記差の代表1件を初回受理後に再送し、HTTP、保存結果、命令状態を比較する必要がある。部分継続の範囲変更提案も旧・Rust の製品経路で比較する必要がある。
