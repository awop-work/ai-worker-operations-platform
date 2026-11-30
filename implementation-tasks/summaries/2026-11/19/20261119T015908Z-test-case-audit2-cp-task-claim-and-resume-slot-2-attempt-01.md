# test-case-audit2-cp-task-claim-and-resume 実行Summary

- Task: test-case-audit2-cp-task-claim-and-resume
- Worker: slot-2
- Attempt: 9c8397b9-7611-49dc-a834-04f4d676f41a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T01:59:08.781Z

## 実行結果

指定57宣言のうち、Reservation範囲の5件を判定した。残る52件は、テスト本体、実使用の呼び出し経路、近い代替テストの照合が不足しているため未判定。固定HEADは指定されたe093d39b45979b5e05303a6bb7f6600b8e4b0c6fと一致した。ファイルの変更、テスト実行、外部接続、DB操作は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミットe093d39b45979b5e05303a6bb7f6600b8e4b0c6fと一致。
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|107|残す|親パスと子パスが重なる場合、見逃すと競合する範囲を同時受領できる。近い代替は同一パスのREAD/WRITE組合せを検査しており親子関係を検査しない|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:398、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:268、tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218、spec/requirements/06-task-assignment.md:39: 判定済み
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|117|残す|異なるパスを重複扱いすると独立した作業の受領が不必要に拒否される。近い代替は同一パスのREAD/WRITE組合せを検査する|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:398、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:268、tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218、spec/requirements/07-conflict-and-gates.md:172: 判定済み
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|127|残す|範囲全体を解釈できない場合に非重複と判定すると、既存Reservationと競合する受領を許す。近い代替は有効な範囲での種別の組合せを検査する|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:366、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:410、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:268、tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:218: 判定済み
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|131|残す|有効な要素と解釈不能な要素が混在する範囲で後者を無視すると、競合する受領を許す。127行の全体が不明な入力とは部分的な解析成功の有無が異なる|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:357、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:410、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:268、tests/unit/awop-06-02-claim-reservation-transaction.test.ts:127: 判定済み
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|141|残す|Repository外へ脱出する相対パスを有効な非重複範囲として扱うと競合を見逃す。127行の不明な構造とはパス正規化の失敗条件が異なる|src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:338、src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:410、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:268、tests/unit/awop-06-02-claim-reservation-transaction.test.ts:127: 判定済み
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|148|未判定|不正入力エラーの利用箇所と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:148: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|154|未判定|設定不正時の読取順が実使用で観測されるかと代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:154: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|180|未判定|各エラーの識別・メタデータを消費する経路と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:180: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|230|未判定|エラーメッセージの利用経路と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:230: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|252|未判定|ロック後の適格性読取について製品呼び出し経路と近い競合テストの照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:252: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|290|未判定|単独トランザクションの再試行経路と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:290: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|312|未判定|呼び出し元所有トランザクションでの競合伝播と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:312: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|335|未判定|Contract fenceの失敗分類を消費する製品経路と代替検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:335: 未判定
- CASE|tests/unit/awop-06-02-claim-reservation-transaction.test.ts|349|未判定|savepoint失敗時の実際の呼び出しとロールバック検証の照合が不足|tests/unit/awop-06-02-claim-reservation-transaction.test.ts:349: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|633|未判定|通常再開と旧Executionのfenceについて製品入口と代替テストの照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:633: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|731|未判定|Membership・Role失効時の再開拒否と代替認可テストの照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:731: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|767|未判定|Membership更新との競合条件と実DBの近い代替テストの照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:767: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|789|未判定|呼び出し元が失敗を捕捉した場合の部分書込みと代替テストの照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:789: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|832|未判定|Execution検証読取の失敗注入箇所とロールバックの代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:832: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|897|未判定|restore再bindのCAS後読取失敗と保存状態の代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:897: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1018|未判定|古いDecisionと不正な再bind前データの製品到達経路および代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1018: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1056|未判定|指定Decisionが新しいDecisionに置換された場合と近い代替の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1056: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1110|未判定|restore時のCAS・CAS後不一致と他のロールバック検証の差異の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1110: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1169|未判定|restore後のRunner session・generation再bindの製品経路と代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1169: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1286|未判定|本番Queueの再開優先順位とdispatchトランザクションの代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1286: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1352|未判定|実行中Taskと再開可能Taskが競合する場合の要件および代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1352: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1439|未判定|最新Conflict Decisionが古い場合の再開入口と代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1439: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1459|未判定|Repository baseline変更時の再開入口と代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1459: 未判定
- CASE|tests/integration/awop-06-08-resume-priority-execution.test.ts|1479|未判定|Runner Offline時の再開入口と代替検証の照合が不足|tests/integration/awop-06-08-resume-priority-execution.test.ts:1479: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|102|未判定|エラー識別情報の製品利用経路と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:102: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|116|未判定|疎な依存配列・accessor入力の実使用到達経路と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:116: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|131|未判定|疎なgraph配列と大きなgraphの実使用到達経路および代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:131: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|150|未判定|Proposalから子Task・依存関係・親範囲再計画への製品接続と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:150: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|185|未判定|明示された親範囲の継続・依存判定と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:185: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|206|未判定|サーバー読取versionによるWAITING遷移CASの実呼び出しと代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:206: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|227|未判定|対応する親Task状態の形式が製品経路で発生するかと代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:227: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|242|未判定|不正versionと親scope外の範囲の検証責務および代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:242: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|263|未判定|親を経由する依存cycleの製品到達経路と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:263: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|282|未判定|独立範囲がない親のWAITING遷移について要件と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:282: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|301|未判定|現在の親Executionがない状態の実製品経路と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:301: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|316|未判定|古い親Executionによる再計画と近いstale検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:316: 未判定
- CASE|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts|331|未判定|親ReservationがHELDでない場合の製品経路と代替検証の照合が不足|tests/integration/awop-07-10-c1-parent-replan-waiting.test.ts:331: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|187|未判定|不正operationが製品境界に到達する条件と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:187: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|194|未判定|不正advisory結果の実製品経路と情報漏えいに関する代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:194: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|210|未判定|advisory lock競合の製品呼び出しと近い競合テストの照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:210: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|226|未判定|snapshotと期限境界を消費する製品経路および代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:226: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|260|未判定|Execution identity不一致の発生経路と代替認可検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:260: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|314|未判定|最新attempt選択の製品経路と古いExecution拒否の代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:314: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|337|未判定|注入clock・transaction境界の製品配線と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:337: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|354|未判定|期限切れLeaseでのResult Authorizationと近いstale result検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:354: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|445|未判定|generationまたはtransaction不在時の実製品経路と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:445: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|475|未判定|不正lookup時刻の発生可能性と代替入力検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:475: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|495|未判定|不正lookup identityの発生可能性と代替入力検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:495: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|510|未判定|予期しないtransactionエラーの外部表示経路と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:510: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|530|未判定|lookup失敗時のtransaction中断と安全なメッセージの代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:530: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|566|未判定|rollback失敗時の外部表示経路と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:566: 未判定
- CASE|tests/unit/awop-04-02-D0-active-controller-execution.test.ts|589|未判定|transaction retryで失敗したlookupを引き継ぐ故障と代替検証の照合が不足|tests/unit/awop-04-02-D0-active-controller-execution.test.ts:589: 未判定

## Findings

- 報告（未検証）: Reservation範囲の5件は、受領時の重複判定に直接つながり、比較した近い代替テストでは各入力条件を検証していない。
- 報告（未検証）: 117行のテスト名はRepositoryに言及するが、本体は同一比較内の異なるパスを渡している。判定はその実際の入力に基づく。
- 報告（未検証）: 残り52件について削除可否を結論するには、各テスト本体を読み、要件、実使用の呼び出し元、対象のDB mutation、および近い代替テストを照合する必要がある。

## Follow-up

- 未判定52件の監査を継続し、各ケースの発生条件、故障時の影響、削除時に必要な代替を具体的に照合する。
