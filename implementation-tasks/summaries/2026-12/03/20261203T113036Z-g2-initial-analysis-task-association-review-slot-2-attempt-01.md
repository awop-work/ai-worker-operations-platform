# g2-initial-analysis-task-association-review 実行Summary

- Task: g2-initial-analysis-task-association-review
- Worker: slot-2
- Attempt: a096c351-e353-434a-acbe-29c72b9b3a20
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T11:30:36.003Z

## 実行結果

現行 Rust のタスク付き binding に対する 503 と結果拒否を特定した。旧 TS では binding を taskId 付きで作成できた一方、指定 commit の HTTP claim は taskId 付き command を拒否し、Draft ingress も taskless 限定だった。既存 wire を変えずに結果受付を広げる案はあるが、正規の公開経路、対応 Ticket、Draft 永続化の条件は指定範囲の証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- ローカル Git の 26d9455 と指定 Rust ソース・契約・試験・requirements/08-maps.md の静的照合: 実施。DB 接続、試験実行、ファイル変更、外部接続は行っていない。指定された crates/awop-control-plane/src/baseline_analysis.rs は存在しなかった。

## Findings

- 報告（未検証）: 観測: 旧 26d9455 の src/control-server/analysis/initial-analysis.ts:387 と :915-1007 は任意の taskId を解析し、Project 認可、Runner 認可、Repository Runner Binding の確認後に analysisBinding.issue へ渡す。src/control-server/persistence/analysis-binding-repository-store.ts:193,300-306 は snapshot.taskId を保存する。ただし、この内部 start を taskId 付きで呼ぶ実際の production 呼出元は特定できていない。旧 src/app/api/projects/[projectId]/baseline-analysis/route-implementation.ts:345,563-607 の Browser start は taskId を渡さない。
- 報告（未検証）: 観測: 旧 src/control-server/runner/initial-analysis-production-transport.ts:132-182 は connected principal の Runner・owner、ACTIVE、ACCEPTED、未期限切れ、Draft 不在の候補から Project／Repository の TASK_EXECUTE 認可を確認し、taskId があれば command 作成へ渡す。しかし同 commit の src/control-server/runner/initial-analysis-runner-transport.ts:254-259 は taskId 付き入力を明示拒否するため、旧 HTTP claim がその候補を正常配送できたとは言えない。旧 claim route の非認証エラーは 503 になる。
- 報告（未検証）: 観測: 旧 messages route は認証後に transport.receive を呼び、成功 204、認証失敗 401、その他の失敗 409。旧 transport の :410-417 は envelope の taskId と executionId を拒否する。結果の :590-659 は binding を読み、Project、Repository、Repository Runner Binding、analysis binding、Runner、analyst、基準 Commit／Map 情報を照合するが、その照合関数自体は binding.taskId を比較しない。一方、旧 src/control-server/runner/initial-analysis-runner-draft-ingress.ts:101-117,230-235 は binding.taskId と Draft taskId の存在を拒否する。結果の ACK と Draft 保存は分けて判断する必要がある。
- 報告（未検証）: 観測: crates/awop-control-plane/src/runner_initial_analysis_claim.rs:143-172 は Runner・owner、ACTIVE、ACCEPTED、期限、Draft 不在の候補から Project／Repository／Runner Binding、membership、TASK_EXECUTE を照合した後、先頭の task_id 非 NULL で 503 を返す。その行が先に選ばれると後続の taskless 候補も配送されない。runner_session.rs:83-85,218-220 に claim と messages が接続されている。
- 報告（未検証）: 観測: runner_initial_analysis_messages.rs:91-105,123-141,245-302 は envelope・scope・payload の Project／Repository、認証済み Runner と owner、Repository Runner Binding、Map snapshot、digest を照合し、ロックした binding に task_id IS NULL を要求する。タスク付き binding は ACK と Draft の分岐前に拒否され、同 :362-367 の結果は 409。connected_runner は接続中 session と current restore generation を検査し、device credential も同一 transaction で確認する（runner_session.rs:274-290、messages.rs:246-260）。
- 報告（未検証）: 提案: taskId を wire に追加せず、認証済み principal と scope から DB の analysis binding を一意に読み、その保存済み taskId をサーバー側の関連として保持する方向を検討する。claim で単に taskId を省いて 503 を消すだけ、あるいは messages の IS NULL を一律削除するだけでは、旧 Draft の taskless 境界を越える。ACK と Draft の条件を分岐し、Draft の Task 関連付け・保存・再送条件を確認してから拡張する。Protocol parser の実装と下流 Draft 保存先は指定読取範囲外のため、この案の wire 適合性や Draft 完了を確証していない。
- 報告（未検証）: 対照と試験案: 専用 PostgreSQL で taskless と task 付きそれぞれについて claim、結果 ACK、Draft 保存と同一結果の再送を確認する。task 付きが候補順の先頭にある場合の taskless 側への影響、異なる Project／Repository／Runner／owner／Repository Runner Binding、無効 credential、切替済み session／restore generation、失効 binding、異なる Map snapshot・digest・resultId を拒否し、拒否時に mutation がないことを確認する。重複と同時配送では一度だけ反映されることも確認する。runner_session_http.rs:34-35 の既存 DB 試験は isolated PostgreSQL を要する ignore 指定で、初期解析 claim／messages を扱う試験は同ファイル内で見つからなかった。
- 報告（未検証）: 要件の根拠: requirements/08-maps.md:130-142 は Repository 単位で Project Admin が明示的に開始し、解析結果を Draft に保存することを要求する。通常 Task を必須とはしていない。タスク付き初期解析を公開する条件や対応する正式 Ticket は、この要件箇所だけでは特定できない。

## Follow-up

- 正式 Ticket と、taskId 付き InitialAnalysis.start の実際の production 呼出元を含む読取範囲を指定する。
- Protocol の初期解析 command／result／Draft の schema と、現行 Draft 永続化・認可処理を読取範囲に追加し、taskId を wire に載せない案と保存・再送の完全性を検証する。
