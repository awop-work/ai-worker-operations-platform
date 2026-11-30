# runner-remote-cancel-validation-review-20261107 実行Summary

- Task: runner-remote-cancel-validation-review-20261107
- Worker: slot-1
- Attempt: 3e76dceb-d832-4d3c-9b7d-d37df4f39d88
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-07T03:53:17.959Z

## 実行結果

提案された計画は確認済みの競合を対象にしているが、受入条件を検証するにはテストの配置・実行指定と、Finalizer、再送、確認処理の中断点を具体化する必要がある。これはテスト計画のレビューであり、製品修正や提案テストの成功を受け入れるものではない。

## 変更Path

- なし

## 検証

- 読み取り専用のソース・Ticket・既存テスト・3件の再現プローブの確認: 実施。テスト、アプリケーションコード、Git操作、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 要件との照合: AWOP-05-05-C0は再接続後の旧Command／Result拒否、Credential失効・権限喪失後の処理停止を求める。AWOP-07-12-R6は旧Session・Generation・dispatch attemptの拒否、CLOSED確認後のDelete、ABSENT確認後の終端化、通知消失後のRemote再照合を求める。提案の第1・第2条件はこれらを反映するが、Session競合の局所修正で認可やControl Plane側の終端化まで検証済みとは言えない。根拠: implementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.md、implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-12-R6-production-remote-cancel-transport.md。
- 報告（未検証）: 現状の実行経路: installed hostは共有transportのcurrentSessionを渡す（runner/src/runtime/remote-cancel-production-host.ts:1939、:1996）。loopは反復開始時にSession IDとGenerationを確認するが、pending取得やclaimのawait後は再確認せずFinalizerを呼ぶ。Finalizer後のResult送信、確認outbox処理にも同じ中断点がある（runner/src/runtime/remote-cancel-loop.ts:113、:135、:183）。初回取得時にはRunner IDも確認するが、継続中の同一Session ID・GenerationでのRunner ID変更を検出するテストも必要である。
- 報告（未検証）: 報告済みベースライン: coordinator報告では、loop単体のpending／claim各3種のSession切替が計6件失敗し、接続維持2件は成功。実Session・loop・Finalizer・Journalを組み合わせたclaim中とRemote観測中の切替は各3件、計6件失敗し、各正常系は成功した。既存Finalizer単体5件、loop結合8件、production host構成5件は成功と報告されている。これらは過去の修正前結果であり、本レビューで再実行していない。根拠: implementation-tasks/summaries/2026-11/07/20261107T034500Z-coordinator-remote-cancel-regression-check.md。
- 報告（未検証）: 3プローブの範囲: .runner-remote-cancel-loop-red-20261107.tsは偽Finalizerを使い、pending／claim中の切断・再接続・Generation変更でexecuteが呼ばれないことを確認する。.runner-remote-cancel-claim-red-20261107.tsと.runner-remote-cancel-observation-red-20261107.tsは実Session・loop・Finalizer・ファイルJournalを組み合わせ、それぞれclaim中とCloseの事前観測中に切替え、偽CloseとResult送信の回数を検査する。いずれも接続維持を対照に持つが、Stop、別Runner、Delete、Revert、送信後の再送や確認状態は検査しない。HTTPとGit／gh processは偽ポートであり、実GitHub、実プロセス、native挙動の証拠ではない。
- 報告（未検証）: 単体テスト: 既存FinalizerテストはJournal障害、Close結果保存失敗後の照合、既存CLOSED／ABSENT、branch identity変更、Revert作成と統合確認を扱う（runner/tests/unit/awop-07-12-r6-remote-cancel-finalizer.test.ts:63）。第3条件の「Finalizer awaitの少なくとも1箇所」だけでは、第1条件に列挙されたbinding、Journal、観測、結果処理の全境界を保証できない。各境界で決定的に停止・再開するテストが必要。
- 報告（未検証）: 統合テスト: 既存loopテストはClose→Delete、Revertのpending／再claim、Result通知消失後のClose再照合、production HTTP adapter、確認の拒否・送信失敗を扱う（runner/tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:53、:204、:348、:439、:574）。正常時や既存の通知障害はSession切替中の安全性を立証しない。既存production hostテストは保存Generation等の構成を扱うが、宣言されたnode --testの対象には含まれていない。
- 報告（未検証）: 必要な時点: pending取得、claim、binding解決、Journal受領・intent永続化、各Remote事前観測、mutation開始後・事後観測、Journal結果保存、Result送信前・送信中／ACK後・通知記録、確認一覧・結果確認・確認送信中／ACK後・markSent／quarantineを区別する。切断、再接続、新Generation、別Runner、Stopを適切な境界で試し、接続維持と正常な送信・確認を対照にする。既に開始したprocessや送信は停止できたと仮定せず、未開始の後続操作を禁止し、結果不明として回復させる。
- 報告（未検証）: 必要なaction／replay: Close、Delete、Revertは異なる観測・mutation経路を通る（runner/src/cancel/remote-cancel-finalizer.ts:444、:480）。少なくとも各actionの事前観測後の無効化、Close／Deleteのmutation結果不明後の再照合、Revertの未作成・OPEN・MERGED確認と再claimを検査する。JournalのNEWとREPLAY、未通知・通知済み、同一identityと不一致、観測不能／変更済みを区別し、無条件の再mutation、成功捏造、pending消失、旧SessionからのResult／確認進行がないことを確認する。
- 報告（未検証）: 最小追加提案: 既存2テストファイルに、実Session・loop・Finalizer・Journalと偽HTTP／processを用いるパラメータ化ケースを追加する。pending／claimとbinding・Journal・観測の中断点にはSession変更とStopの行列を置き、Close／Delete／Revertの各mutation直前を少なくとも各1件検査する。別途、mutation後の不明状態から新Sessionで再照合し二重mutationせずpendingを保持するケースと、Result／確認の送信中・ACK後の切替で通知状態と再送を検査するケースを置く。実行前後のJournal状態、process起動・送信回数、identityと結果を明示的にassertし、各経路に接続維持の対照を置く。
- 報告（未検証）: ローカル結合とコマンド: 宣言された2つのtsc --noEmitは型検査のみ、3つ目はテストを出力し、node --testは明示された2ファイルのみ実行する。新規テストを別ファイルに置くならその出力先をnodeの引数に追加する。production hostテストを回帰対象とするなら同ファイルも追加する。git diff --checkは差分の空白等の検査であり、動作や未追跡ファイルの内容を保証しない。出力先を隔離コピーまたはライブリポジトリ外に置くという第4条件をコマンドの作業ディレクトリと出力先で具体化し、実際に実行したファイルと入力hashを記録する。
- 報告（未検証）: 外部・手動の境界: これらのローカル結合テストは偽HTTP／process越しのRunner内の合成を示すもので、実Control Plane Routeからterminal transactionまでのR6全体の結合、実GitHubのClose／Delete／Revert、実Credential、native、Hosted環境や実行中processの停止を証明しない。standalone connectは共有Session sourceを持たないため、その既存の接続・再接続とStopの動作を別に対照確認し、観測できないSession変更を検知できるとは主張しない。

## Follow-up

- なし
