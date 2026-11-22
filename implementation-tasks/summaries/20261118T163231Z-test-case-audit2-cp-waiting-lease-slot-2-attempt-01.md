# test-case-audit2-cp-waiting-lease 実行Summary

- Task: test-case-audit2-cp-waiting-lease
- Worker: slot-2
- Attempt: fd6dbec8-cd7c-45b2-aa8e-93a27898b262
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-18T16:32:31.319Z

## 実行結果

固定リビジョン e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の指定26宣言を判定した。19件を残し、7件を削除可と判断した。製品・テストの変更や実行、外部接続は行っていない。削除可は現在の製品経路と比較対象に基づく判断であり、未接続の補助関数を将来接続する場合の検証不要を意味しない。

## 変更Path

- なし

## 検証

- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|262|残す|WAITINGのExecution・Lease・Session等の所有者や世代が不一致の場合、誤った再開や別Task受領の判断を防ぐ必要がある。|src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:292、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:312
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|299|残す|Restore前の停止済みExecutionから現世代の再接続Sessionへ移る場合、正当な再開が拒否される故障を検出する。|src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:285、src/control-server/task-assignment/queue/queue-repository.ts:1416
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|321|削除可|不一致後のプロパティ読取順はPrismaの通常のレコードでは観測される製品挙動ではない。不一致を拒否する検証は262行に残る。|tests/unit/awop-06-06-waiting-lease-release.test.ts:262、src/control-server/task-assignment/queue/waiting-task-authoritative-state.ts:307
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|340|残す|他者待ち・本人待ち・再開可能・競合・Lease保持を取り違えると、受領可能なTaskを拒否するか、不適切な並行受領を許す。|src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:312、src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:469、requirements/06-task-assignment.md:88
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|436|残す|不正な識別子、世代、結果番号、停止証明を受け入れると、完全な停止証明なしに解放処理へ進み得る。|src/control-server/task-assignment/queue/waiting-lease-release.ts:190、src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:308
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|453|残す|未完了・オフラインを安全停止と誤認すると実行中のLeaseを解放し得る。停止証明の正規化も実際の解放入力で使われる。実行枠の補助関数自体は製品内呼出しを確認できなかった。|src/control-server/task-assignment/queue/waiting-lease-release.ts:190、src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:308、requirements/07-conflict-and-gates.md:232
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|510,531|削除可|容量判定・Lease表現の補助関数は現行srcでは定義と再exportのみで、製品経路からの呼出しを確認できない。このテストを削除しても実行中の製品経路の回帰検出は失われない。実行枠の要件自体は引き続き検証が必要。|src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:582、src/control-server/task-assignment/queue/queue-ordering.ts:655、requirements/06-task-assignment.md:84
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|568|残す|別Taskの実行中に待機が解除された場合、現在のTaskを強制停止せず、終了後に再開を優先する判断を守る。類似テストは別の候補選択関数を対象とする。|src/control-server/task-assignment/queue/queue-repository.ts:1423、tests/unit/awop-06-08-resume-priority-execution.test.ts:153、requirements/06-task-assignment.md:92
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|587|削除可|WAITING実行の検証補助関数は現行srcで定義と再export以外の呼出しを確認できず、この単体テストは製品経路を保護していない。実際の解放境界の所有関係と停止確認は別途検査される。|src/control-server/workflow/execution-validity.ts:494、src/control-server/workflow/execution-management.ts:17、tests/unit/awop-06-06-waiting-lease-release.test.ts:917
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|723|残す|安全停止後にLeaseのみ解放しClaimとReservationを維持することに加え、再送時のALREADY_RELEASEDを検証する。近い実DBテストは状態保持を確認するが、この再送結果は確認していない。|src/control-server/task-assignment/queue/waiting-lease-release.ts:489、tests/integration/awop-06-09-r4-safety-product-paths.test.ts:808、requirements/03-request-contract.md:58
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|750|残す|古いExecutionに属する停止結果を現在のLeaseに適用すると、稼働中の実行枠を誤解放し得る。|src/control-server/task-assignment/queue/waiting-lease-release.ts:309、src/control-server/task-assignment/queue/waiting-lease-release.ts:351
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|771|残す|永続化済みCommand・Resultの識別子、世代、結果番号や成功状態が証明と違う場合に解放を拒否する。受信データの一致だけでは永続証明の整合を代替できない。|src/control-server/task-assignment/queue/waiting-lease-release.ts:270、src/control-server/task-assignment/queue/waiting-lease-release.ts:309
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|807|削除可|Proxyによる永続レコードのフィールド読取順・回数の固定は、通常のPrismaレコードでの拒否や書込み防止とは別の実装詳細である。不一致時の拒否と無変更は771行に残る。|tests/unit/awop-06-06-waiting-lease-release.test.ts:771、src/control-server/task-assignment/queue/waiting-lease-release.ts:327
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|845|残す|Queue経由の解放で呼出し元の日時を使うと、永続化される解放時刻がサーバー時計と一致しなくなる。製品のQueueラッパーと時計の接続を確認する。|src/control-server/task-assignment/queue/queue-repository.ts:1485
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|860|残す|停止要求のみで完全な停止確認がない場合、Leaseの状態・時刻・versionを維持し、早期解放を防ぐ。453行は主にポリシーとパーサーであり、解放Transactionの無変更を直接確認しない。|src/control-server/task-assignment/queue/waiting-lease-release.ts:190、tests/unit/awop-06-06-waiting-lease-release.test.ts:453
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|883|削除可|内部エラーの英文や未型付けの未知code・null fieldに対する厳密な文言は、確認した解放・受領経路の安全判定を左右しない。実際に使うエラー識別と伝播は904行などに残る。|src/control-server/task-assignment/queue/waiting-lease-release-policy.ts:60、tests/unit/awop-06-06-waiting-lease-release.test.ts:904
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|904|残す|発行済みの解放エラーがQueue境界で別の永続化エラーに変換されると、呼出し側が失敗理由を区別できない。|src/control-server/task-assignment/queue/waiting-lease-release.ts:540、src/control-server/task-assignment/queue/queue-repository.ts:1497
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|917|残す|Claim・Execution・Leaseの所有者、Session、世代や状態が変化した場合、古い結果によるLease更新を拒否する。|src/control-server/task-assignment/queue/waiting-lease-release.ts:392、src/control-server/task-assignment/queue/waiting-lease-release.ts:457
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|934|残す|Result bridgeのProject・Command・Execution・Session・世代・成功状態が一致しなければ、無関係なResultからLease解放に進まない。|src/control-server/runner-transport/task-transport.ts:2942、src/control-server/task-assignment/queue/waiting-lease-release.ts:570
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|955|削除可|safeSummaryとProjectのProxy読取順は通常のResultレコードで必要な製品契約ではない。Project不一致時に照会・更新しないことは934行が検証する。|tests/unit/awop-06-06-waiting-lease-release.test.ts:934、src/control-server/task-assignment/queue/waiting-lease-release.ts:570
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|976|残す|Result受付後にExecution・Claim・Leaseの対象やversionが変わった場合、古いResultで現在のLeaseを書き換えることを防ぐ。直接解放の917行とはbridge固有の照会とversion fenceが異なる。|src/control-server/task-assignment/queue/waiting-lease-release.ts:601、src/control-server/task-assignment/queue/waiting-lease-release.ts:646、tests/unit/awop-06-06-waiting-lease-release.test.ts:917
- read-only source review: CASE|tests/unit/awop-06-06-waiting-lease-release.test.ts|1002|削除可|Claim不一致後のProxy読取順と後続Execution照会の省略は、拒否と更新防止に必要な契約ではない。Claim不一致で更新しない検証は917行に残る。|tests/unit/awop-06-06-waiting-lease-release.test.ts:917、src/control-server/task-assignment/queue/waiting-lease-release.ts:408
- read-only source review: CASE|tests/integration/awop-06-06-waiting-lease-release.test.ts|915|残す|不完全なWAITING projectionがあるProjectによって、別Projectの候補選択が停止する故障を実DBのQueue経路で検出する。943行は完全な再開可能状態を使うため代替にならない。|tests/integration/awop-06-06-waiting-lease-release.test.ts:923、tests/integration/awop-06-06-waiting-lease-release.test.ts:951、requirements/06-task-assignment.md:102
- read-only source review: CASE|tests/integration/awop-06-06-waiting-lease-release.test.ts|943|残す|再開可能なWAITING AssigneeだけをProject横断で制限し、別Assigneeと再開候補には公平な順番を与えるQueue選択を実DBで検証する。|tests/integration/awop-06-06-waiting-lease-release.test.ts:956、requirements/06-task-assignment.md:90、requirements/06-task-assignment.md:102
- read-only source review: CASE|tests/integration/awop-06-06-waiting-lease-release.test.ts|994|残す|Queue選択を通らないClaim入口でも、他Projectに再開可能WAITINGがある同一Assigneeを拒否し、Claim・Lease等を作成しないことを検証する。943行のScheduler検証では代替できない。|tests/integration/awop-06-06-waiting-lease-release.test.ts:1011、src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:312、requirements/06-task-assignment.md:90

## Findings

- 報告（未検証）: 指定23件のunit宣言と3件のintegration宣言を各1回ずつ判定した。
- 報告（未検証）: requirements/ は仕様リポジトリ ai-worker-operations-platform の相対パス。src/ と tests/ は control-plane の相対パス。
- 報告（未検証）: 実DBテストは専用DBと明示的な有効化が必要であり、依頼の制約に従って実行していない。

## Follow-up

- なし
