# control-audit-error-boundary-review-20261109 実行Summary

- Task: control-audit-error-boundary-review-20261109
- Worker: slot-2
- Attempt: a8aaf0b7-8285-439d-894e-3f760b7ba215
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T12:59:33.662Z

## 実行結果

監査 Store のエラー識別レジストリを除去する方針と、Task state の再試行・ロールバック上の条件を静的に調査した。全 append 呼び出し元の最終的な公開応答とトランザクション境界までは追跡できていない。ファイル変更、テスト、DB 接続は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/audit-event-store.ts: 指定 SHA-256 39b2a1291772c0ea6cdff7ed08b7fa307a45c518d4ffa158082b49d129547fbc と一致。
- 静的なソース検索・読取: 指定範囲内の Store、Task state、代表的な append 呼び出し元、指定要件、対象テストを確認。実行テストと DB 検証は契約により未実施。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/audit-event-store.ts:123 は安全な固定メッセージの Store エラーを生成する。DB 書込時の P2034 または P2010/meta.code=40001 は :143 で詳細を捨て、発行したエラーを WeakSet に登録する。:129 の述語はその登録済みエラーと、同じコード形状を持つ生の値を再試行可能と判定する。生のコード判定自体は構造的であり、偽造不能ではない。
- 報告（未検証）: 観察: Store のエラーファミリー判定の production 利用は同ファイル :316 の create 捕捉内だけで、Store コードや型を参照する他の production consumer は検索上見つからなかった。Store の serialization 述語の production consumer は src/control-server/task-assignment/task-state-repository.ts:48 のみで、transition、cancel、resume が使用する。他の同名述語は独立実装である。
- 報告（未検証）: 観察: task-state-repository.ts:1613、:1640、:1729 は Serializable transaction を最大3回実行し、競合なら次の試行、非競合または最終試行なら既知の domain error を保持するか安全な persistence error に変換する。cancel は transaction 内の監査検証失敗を記録し、最終失敗時にのみ同じ例外に対応する診断を通知する。resume は caller-owned transaction conflict を先に再送出する。これらの順序を維持する必要がある。
- 報告（未検証）: 観察: cancel-state-machine.ts:1654-1699 は状態履歴を作成後に監査を追加する。cancel-audit-boundary.ts:429-444 は append の例外を捕捉せず伝播し、transaction callback が失敗するため、それ以前の変更もロールバックされる。Store 自体は外側の transaction を受け、入れ子 transaction を作らない（audit-event-store.ts:331-344）。
- 報告（未検証）: 観察: 監査 Store は auth/server-bootstrap.ts、auth/invite-production-composition.ts、task-assignment、request、runner-transport、project-access および複数の persistence repository に配線される。例として web-self-task-receipt.ts:149-167 は claim 後に監査を追加し、未知の失敗を TASK_ASSIGNMENT_UNAVAILABLE に変換する（:58-74）。audit-event-query.ts:793-812 は Store の検索失敗を固定の query unavailable エラーに変換する。個々の入口の全 HTTP 応答と transaction 所有者は未確認。
- 報告（未検証）: 観察: cancel-terminal-transaction-effects.ts:223-225 は監査例外を別の transactionError に渡す。その判定は cancel-terminal-transaction-input.ts:91-99 の独立した述語であり、監査 Store の WeakSet を参照しない。現状、監査 Store が包んだ serialization 競合がこの経路で再試行されると断定できない。挙動を変更せずに除去する際は、この経路を暗黙に新規再試行対象にしない。
- 報告（未検証）: 提案: Store の通常の失敗は固定メッセージの組み込み Error に置き換え、create 捕捉のファミリー識別をなくす。retry 情報はエラーの公開 code、name、message、cause、meta に埋め込まず、Task state の各 transaction 試行に閉じた明示的な内部 outcome として伝える。たとえば Store が管理する限定 callback により監査書込競合を記録し、安全な Error を投げて transaction を必ず中断する。外側ではその試行の中断と対応することを確認したうえで再試行し、試行ごとの状態を初期化する。通常の append 呼び出し元には従来どおり失敗を送出する。実装時は中間層の catch がエラーを置換する場合に誤って別の失敗を再試行しないこと、および注入された任意 port が内部 outcome を偽装できない配線を確認する。
- 報告（未検証）: 提案: 生の transaction 競合は現行の P2034 / P2010・40001 判定と再試行順を維持する。これは既存の構造判定であり、すべての偽造された生の Prisma 風エラーを拒否する要件まで満たすものではない。監査 Store が包んだ失敗を文字列や公開プロパティだけで再試行可能と判定する案は、偽造された Store エラーを信頼するため採用しない。
- 報告（未検証）: 検証提案: in-process で append 成功と sequence、lock/findFirst/create の各 DB 失敗、P2034 と P2010/40001、非競合・偽造 Store エラー、詳細非開示、cancel の再試行回数と最終 persistence error、診断の通知順、caller-owned resume の優先順位を確認する。各試行の outcome が次の試行や並行操作へ漏れないことも確認する。
- 報告（未検証）: 検証提案: 専用 test DB で実 Store を使い、成功時の domain mutation と監査の同時確定、監査 insert 失敗時の両方のロールバック、競合時の再試行後の単一確定と再試行尽き時のロールバックを確認する。指定 integration test の tests/integration/awop-09-06-project-scoped-owner-audit.test.ts:102-116 は独自 DB adapter を使用し、:580-600 の rollback は有用だが実 Store の lock・エラー変換を検証していない。
- 報告（未検証）: 要件確認: requirements/06-task-assignment.md:41 は Web と CLI の同時受領で Claim を一つだけ成立させることを要求し、requirements/09-interface-and-artifacts.md:234 以下は監査対象を規定する。今回の二つの引用要件だけから Store 内部エラー表現の追加要件は確認できなかった。

## Follow-up

- 残る静的調査として、全 production append 配線の transaction 所有者、例外変換、公開応答を入口まで照合する。
- 実装前に、試行限定 outcome の配線とエラー置換時の対応付けを具体化し、既存の構造的な生 DB エラー判定をどの信頼境界で受け入れるか確認する。
