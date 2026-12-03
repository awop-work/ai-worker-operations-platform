# review-supervisor-existing-coverage-dec03s 実行Summary

- Task: review-supervisor-existing-coverage-dec03s
- Worker: slot-2
- Attempt: 7784a411-4d9e-4c27-9255-ec6befb4ba46
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T06:40:44.604Z

## 実行結果

旧26d9455とRust 81a55d6、指定された比較記録を読み取り、公開関数と利用先を整理した。初期計画の一部と通常草案の個別ケースは確定候補だが、7種類の構文・参照検査全体を確定する証拠は不足する。特に通常草案と再計画の参照検査は追加照合が必要。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両コミットを確認。読み取り時にGitの一時キャッシュ作成警告が出たが、コミット内容は取得できた。
- git show / git grep と指定TSV・Markdownの読み取り: 既存証拠の静的照合のみ。テストの再実行、DB作成、外部接続は行っていない。

## Findings

- 報告（未検証）: 観察: 旧supervisor-proposal-contract.ts:1091のparseSupervisorProposalは7種類を解析し、不正入力を共通例外に変換する。同:1101のisSupervisorProposalはその成否をbooleanにする。同:1113のhasSupervisorProposalDiscriminatorはproposalKind、kind、typeの自己所有を調べる。Rustの初期計画ではcrates/awop-control-plane/src/request_initial_plan_graph.rs:95-97がProtocol検証済み入力を前提とし、:120-125でTASK_PLANとコンテキストを照合する。3関数それぞれに対応するRust公開関数や7種類の直接比較記録は確認できず、関数単位の同等性は未確定。
- 報告（未検証）: 観察: 旧supervisor-proposal-validation.ts:362と:408の同期・非同期validateSupervisorProposalForServerは入力、構文、strict時のグラフ、参照の取得、検証を順に行う。通常依頼の旧request-intake-result-ingress.ts:391-407と実行継続の旧task-workflow-production-continuation.ts:323に非同期版の利用がある。Rustの初期計画参照はrequest_initial_plan_proof.rs:41-84,105-116、再計画はrunner_workflow_replan.rs:26-59,62-125に分かれている。全般を覆う1対1対応や同期版の比較は確認できない。
- 報告（未検証）: 観察: 旧supervisor-proposal-validation-core.ts:232のisValidationSnapshotはprojectIdとrequestIdの自己所有を確認し、:240のrejectはコード・理由・任意fieldを持つ拒否結果を返す。:499のversionIdForは直接指定を優先し、なければ契約レコードのIDを読む。Rust request_initial_plan_graph.rs:120-125とrequest_initial_plan_proof.rs:70-84は実利用の識別子・版を照合するが、これら3ヘルパーの入力形状、優先順位、拒否オブジェクトそのものの比較記録は確認できない。
- 報告（未検証）: 確定候補: 旧supervisor-proposal-validation-core.ts:1031のvalidateTaskPlanGraphは重複ID、自己依存、循環を拒否する。Rust request_initial_plan_graph.rs:146-150,169-180とProtocol検証済み前提に対し、docs/migrations/rust/2026-11-30-parity/initial-plan-graph-inputs.tsv:28-35,40はchain・forwardを双方受理、同一依存・自己依存・循環・重複IDを双方拒否と記録する。確定できるのは記載された初期計画条件に限る。graph-unknownの同:33は双方拒否・保存ゼロだが、旧汎用検証単体の挙動の証明ではない。
- 報告（未検証）: 観察: 旧supervisor-proposal-validation-core.ts:1123のtaskPlanServerReferenceIdsは新規計画内のIDを除外して既存タスク参照を収集し、既存taskPlanIdの場合はローカル扱いしない。Rust request_initial_plan_graph.rs:169-180は初期計画の依存先を提案内に限定する。initial-plan-graph-inputs.tsv:33の外部依存拒否は通常の初期計画に関する結果であり、既存計画の外部タスク参照を許す汎用検査との同等性は未確定。
- 報告（未検証）: 観察: 旧supervisor-proposal-validation-core.ts:1406のvalidateParsedProposalはidentity、契約範囲、サーバー参照、表示元の順に検査する。Rust request_initial_plan_proof.rs:60-84,105-116は承認済み契約とevidenceの条件を検査し、runner_workflow_replan.rs:98-125は再計画の発行元と確定済みevidenceを照合する。ただし参照不存在、別Project、古い版、契約範囲、表示元の各条件を網羅した共通比較表は確認できない。
- 報告（未検証）: 確定候補: request-intake-oracle-results.tsv:60は通常メッセージによる複数質問の解決と草案保存を両版ACCEPTEDと記録し、:70は未回答質問がある場合の草案保存停止と部分解決のロールバックを両版で確認している。:24-31の不正な影響分析入力は双方409だが、stale-map等のエラー名には差がある。これらは個々の通常草案ケースの証拠であり、提案構文全般の同等性を示すものではない。
- 報告（未検証）: 観察: supervisor-conversation-contracts.tsv:2-12は旧Supervisor専用のCLARIFY・DRAFT命令および9結果をRust通常会話パーサーが拒否したと記録する。supervisor-and-browser-inputs.md:23-27は通常送信先を優先し、旧専用受領入口は配布Rust側で確認できなかったと述べる。これだけでは旧Supervisor検証コードの通常草案・再計画での利用まで不要とは判断できない。
- 報告（未検証）: 観察: evaluator-replan-results.tsv:2-4は全PASS、FAIL、INCONCLUSIVEに対する分類・次アクションを記録する。Rust runner_workflow_replan.rs:13-23は4種類のアクションを受け付け、:42-59は提案と発行時コンテキストの一致を要求する。分類結果の表だけでは、提案のprojectId・taskId・contractVersion・evidenceRefsの不一致や失効時の参照検査は証明できない。
- 報告（未検証）: 既存比較には差もある。initial-plan-graph-inputs.tsv:18はgoal-NELで旧受理・Rust拒否、:22,24はtitleのタブ・複数行で旧拒否・Rust受理を記録する。同:5-6,13は生成タイトルの差を記録する。これらを関数全体の一致として確定しない。

## Follow-up

- 不足例: 7種類それぞれについて有効な最小提案、余分なフィールドまたは別名の重複、不正な必須フィールドを同一入力で比較し、旧parse/is/discriminatorと実際のRust入口の結果を記録する。
- 不足例: 通常草案と再計画で、同じ参照の正常、別Project、存在しないID、古い契約版を各1件比較し、受理・拒否と永続化の有無を確認する。再計画は発行時contextと異なるevidenceRefsも含める。
- 不足例: taskPlanServerReferenceIdsについて、新規計画の外部依存と既存taskPlanIdの参照を各1件調べ、初期計画のgraph-unknown結果と区別する。必要な対応Rust行または比較記録が見つからない公開ヘルパーは未確定のままとする。
