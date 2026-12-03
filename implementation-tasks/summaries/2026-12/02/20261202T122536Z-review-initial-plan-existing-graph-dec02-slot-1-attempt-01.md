# review-initial-plan-existing-graph-dec02 実行Summary

- Task: review-initial-plan-existing-graph-dec02
- Worker: slot-1
- Attempt: ba0d1d80-492e-42a5-8a56-c8d884caf8bb
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T12:25:36.554Z

## 実行結果

両固定版とも、既存グラフを再利用する際にはタスクのタイトルを比較し、相違があれば再利用を拒否する。ただし、適用済みの同一結果を通常どおり再送した場合は、先にDUPLICATEとして処理され、グラフのタイトル比較には到達しない。

## 変更Path

- なし

## 検証

- 固定版26d9455・81a55d6の対象製品コードと既存比較資料を読み取り: 実施。製品、DB、テストを変更せず、再現実行も行っていない。

## Findings

- 報告（未検証）: 観測事実 — タイトル省略時の形成: 旧26d9455のsrc/control-server/request/request-plan-control.ts:720-740はgoalを改行で分割し、最初の空白だけではない行の連続するタブを1個の空白に置換してtrimする。Rust 81a55d6のcrates/awop-control-plane/src/request_initial_plan_graph.rs:152-163も最初の非空行を使うが、各タブをそれぞれ1個の空白に置換する。そのため、例えば行中の連続2タブは旧版では空白1個、Rustでは空白2個になる。
- 報告（未検証）: 観測事実 — 保存前の検査: 旧版は形成されたタスクをsrc/control-server/persistence/task-plan-repository-input.ts:338-348, 623-640のparseTitleで検査する。空文字、前後空白、制御文字、UTF-16コード単位で4096超を拒否し、goalも同ファイル:351-364で4096以下を要求する。Rustはrequest_initial_plan_graph.rs:84-93, 152-163のtextでgoalと明示タイトルを非空、前後空白なし、UTF-16で64000以下などと検査し、省略時の形成後タイトルを別途textに通さない。保存はrequest_initial_plan_store.rs:259-273のINSERTが形成値を使う。Protocol検査を含めた入力全体での実到達範囲は今回再現していない。
- 報告（未検証）: 観測事実 — 旧版の既存グラフ: 承認結果の適用はrequest-plan-control.ts:2550-2567, 2593-2645で権限、現在のRunner、承認済みRequestと契約の版・digest・Evidence等を確認し、同一トランザクション内でcreateInitialTaskPlanを呼ぶ。workflowSource付きの製品経路は同ファイル:1899-1908からrepository.createへ進み、task-plan-repository-storage.ts:940-1006で承認済み契約、Plan ID・Request・契約・状態・scope・件数・Group等を確認する。その後同ファイル:1017-1047で同一Task IDのtitle、overview、kind、scope、作成者、担当者などを比較し、title相違はfailConflictとなる。依存関係も同ファイル:1059-1096で照合する。
- 報告（未検証）: 観測事実 — Rust版の既存グラフ: runner_conversation_delivery.rs:191-232, 263-337は認証済みRunnerの命令と結果の対応、受領状態、現行の権限・Runner対象・入力回答を確認する。request_initial_plan_proof.rs:11-17, 41-135は成功した承認結果とTASK_PLAN、承認済みRequest・最新版契約・digest・Evidence・Map等を検証する。続くrequest_initial_plan_store.rs:79-145のreuse_graphは同じproject、Plan ID、Request、承認契約、READY状態とscope、GroupおよびTask件数を確認した後、Task ID、Group、title、overview、kind、作成者、未割当とscopeを照合する。titleが異なればFailure::Conflictとなる。さらに依存関係、同一restore generationのQueue行、impactを検査する（同ファイル:147-175）。
- 報告（未検証）: 観測事実 — 同一結果の通常の再送: 旧版のsrc/control-server/persistence/request-conversation-operation-repository.ts:290-302, 332-350, 903-929では結果ID、キー、digest、命令とRunner bindingを確認し、APPLIEDならDUPLICATEを返す。Rustのrunner_conversation_delivery.rs:237-262も受領行の識別情報・JSON内容とdigestを照合し、APPLIEDの一致結果をDUPLICATEとして返してから初回計画処理へは進まない。識別情報や内容の不一致は競合となる。
- 報告（未検証）: 観測事実 — 比較資料の範囲: specのdocs/migrations/rust/2026-11-30-parity/initial-plan-task-group-display.mdは同じ承認結果による両版の通常の初回作成を比較し、Plan・Group・Task各1件とACCEPTEDを記録している。runner-queue-http-entries.md:3-10のDUPLICATE実測はSAFE_STOPPED結果の再送であり、タイトル差を持つ既存初回計画の再利用を実測した証拠ではない。
- 報告（未検証）: 判断 — タイトル相違の比較に到達するには、通常のAPPLIED同一結果再送による早期DUPLICATEを抜け、適用可能な新規受領または期限切れ等で再取得可能な受領として進む必要がある。さらに有効な命令・Runner binding・現在の認可・承認済み契約・証拠等を満たし、同じPlan IDの既存グラフと、その前段のscope・Group・件数などの検査を通る必要がある。Plan ID省略時は両版ともoperation IDを含めて導出するため、別操作で同じ既存Planを対象にするにはその識別条件も満たす必要がある。上記はコード上の到達条件であり、その組合せの実行可能性と応答は再現していない。

## Follow-up

- なし
