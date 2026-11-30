# control-cli-read-v2-design-review-20261106 実行Summary

- Task: control-cli-read-v2-design-review-20261106
- Worker: slot-1
- Attempt: 187f5c03-5c6e-45b6-a750-8bbd40dd62c8
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-06T01:24:03.666Z

## 実行結果

提示されたアルゴリズムについて、記述どおりに拒否理由と Error を read 呼び出しごとに保持し、既存の読取順と構造的な例外分類を維持する限り、新たな認可バイパスや Task 開示は確認できない。ただし実装差分はまだ存在せず、既存テストだけでは等価性を実証できない。

## 変更Path

- なし

## 検証

- 対象ソース、指定 Unit／Integration Test、正式 Ticket、要件の静的確認: 完了。契約に従い、テスト実行、DB 接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: 正式 Ticket は本人に割り当てられた Task のみを返し、権限喪失、別 Project、古い Session、読取競争時に情報を漏らさず停止することを要求する（ai-worker-operations-platform/implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C2-D1-control-cli-task-read.md:25、:35）。要件も CLI には本人への明示割当と着手可否を表示すると定める（ai-worker-operations-platform/requirements/06-task-assignment.md:29）。
- 報告（未検証）: 観察: 現行の transaction は RepeatableRead で、Runner gate の並行読取が完了した後、Session／Generation、Owner、Project Binding の順に拒否し、続いて Membership／TASK_RECEIVE Permission を確認してから Project と Assignee で絞った Task を読む（src/control-server/task-assignment/cli-task-read-production.ts:342、:394、:449、:528、:758、:794）。前段では request と principal の Runner、Owner、Session、Generation を照合する（src/control-server/task-assignment/cli-task-read.ts:85、:151）。この順序と判定を保ち、各 GATE_REJECTED を Task 読取前に throw するなら、拒否理由の優先順位と Task 非開示は維持される。
- 報告（未検証）: 観察: 現行は transaction 外の catch で、発生元を問わず Error の reasonCode が4種のいずれかならその理由に分類し、それ以外は TASK_READ_UNAVAILABLE にする（src/control-server/task-assignment/cli-task-read-production.ts:431、:440、:802）。提案の identity 検査の後にもこの fallback が残れば、外部エラーの分類は維持される。transaction が投げた Error を別の通常 Error に置換した場合は、保存した理由を返さず TASK_READ_UNAVAILABLE とする必要があり、単に理由が記録済みという条件で判定すると transaction 障害を拒否理由に誤分類する。
- 報告（未検証）: 提案上の条件: plain Error と理由は共有状態ではなく個々の read 呼び出しに局所化し、同じ transaction callback 内で理由を記録してからその Error を throw する。これにより同時呼出しや再入で別の呼出しの理由を返さず、拒否を正常 return して transaction を commit する変更も避けられる。現時点では実装がないため、この条件の遵守は未検証。
- 報告（未検証）: 未解決の差異: 現行 readProjection の不正 principal は gate 例外ではなく IDENTITY_UNAVAILABLE を正常 return するため transaction は正常終了する（src/control-server/task-assignment/cli-task-read-production.ts:763）。提案がこの経路まで GATE_REJECTED に含めて throw するなら transaction の終了方法が変わる。通常の公開入口では先に principal を検証するが、production query の直接呼出しや transaction fake からは区別可能であり、対象範囲を明確にする必要がある。
- 報告（未検証）: 検証不足: 指定 Unit の fake は query port／route の成功、本人不一致、例外等を確認するが production transaction の gate や rollback を通さない（tests/unit/awop-09-22-c2-d1-control-cli-task-read.test.ts:57、:80、:103）。専用 DB テストは本人のみ、別 Project、Membership 喪失、Session 失効、受領関連の非 Mutation を確認するが、提案変更の例外 identity、複数 gate 同時失効時の優先順位、外部エラーや同時呼出しは確認しない（tests/integration/awop-09-22-c2-d1/task-read.test.ts:482）。
- 報告（未検証）: 追加を推奨する focused cases: Session／Generation の各不一致、Runner Owner 不一致、Binding 不在・非 ACTIVE、Membership 不在・LEFT・VIEWER と Permission 無効を個別および複数同時に設定し、理由・Task 非開示・Task 読取前停止・既存順序を確認する。transaction fake で callback が同一 Error を throw したこと、置換された例外と commit／transaction 失敗、構造的 reasonCode を持つ外部 Error と通常 Error の分類、並行／再入呼出しの理由の分離を確認する。
- 報告（未検証）: DB テストの競合ケースは transaction 開始後、callback 内の最初の読取を待たせて Session を閉じているため、確立済み RepeatableRead snapshot の途中で失効した場合を検証していない（tests/integration/awop-09-22-c2-d1/task-read.test.ts:535）。同テストは専用 DB の opt-in がなければ skip される（同:16、:37、:482）。過去の Ticket 記録には成功報告があるが、本レビューでは実行結果を確認していない。

## Follow-up

- なし
