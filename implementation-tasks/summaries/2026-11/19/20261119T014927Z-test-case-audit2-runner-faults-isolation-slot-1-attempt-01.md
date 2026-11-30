# test-case-audit2-runner-faults-isolation 実行Summary

- Task: test-case-audit2-runner-faults-isolation
- Worker: slot-1
- Attempt: f2456957-51b8-437d-b6b0-4675e55db754
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T01:49:27.237Z

## 実行結果

固定コミットの52宣言を読み取り専用で調査した。製品経路または実機障害試験用fixtureの安全性に必要と判断できたケースは残す。4宣言は製品到達条件または代替検証の照合が不足しており未判定とした。テストは実行していない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 指定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f と一致。作業ツリーに表示された差分なし。
- 読み取り専用のテスト、実装、要件、CI照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|253|残す|試験専用fixtureの誤起動や余分な入力を拒否する境界。誤起動時は障害試験を意図せず開始し得る|tests/fixtures/awop-12-05-runner/scenario-entry.ts:168、tests/fixtures/awop-12-05-runner/scenario-entry.ts:342
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|296|残す|macOSの経路なし応答を障害中の正常な観測として識別する。誤判定すると試験が中断する|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:400
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|315|残す|空出力や権限エラーを経路なしと誤認すると、実際に通信が遮断された証拠を得られない|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:400、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:613
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|346|残す|復旧時の各段階で失敗した際、固定コードを示しadapter詳細を露出しない。復旧失敗の識別と情報保護に関係する|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:443、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:580
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|424|残す|障害試験とネットワーク復旧が共に失敗した場合、復旧失敗が隠れると利用者が未復旧に気付けない|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:560、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:652
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|454|残す|承認と対象サービスの照合後に停止し、同じサービスを復旧する。誤りは利用者のネットワークに影響する|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:521、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:652
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|851|残す|復旧直後の一時的な経路照会失敗を再試行し、選択デバイスの復帰を確認する。誤りは復旧済み状態の誤判定につながる|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:443
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|872|残す|経路照会の再試行後に別デバイスが返った場合、正常復旧としない。別経路への切替を見逃さない|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:471
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|894|残す|復旧経路の照会エラーが継続した場合、期限で終了する。無期限待機を防ぐ|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:443、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:511
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|913|残す|復旧したサービスに経路が戻らない場合、期限付きで失敗する。復旧確認を無期限に待たない|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:443
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|972|残す|復旧後にサービス一覧から対象が見つからない場合も期限で失敗する。サービス状態の確認不能を正常復旧としない|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:443
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1125,1126|残す|障害試験中のSIGINTまたはSIGTERMで選択したネットワークサービスの復旧を試みる。中断時に無効のまま残る危険がある|tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:598、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:652
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1128|残す|Runnerのheartbeatとlease送信の10秒境界を検証する。送信遅延は切断やlease喪失を招く。後半のOFFLINE・停止時刻はfixtureの合成timelineであり製品経路の証明ではない|src/transport/heartbeat-lease.ts:443、spec/requirements/07-conflict-and-gates.md:360
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1190|残す|破損Checkpointで再開権限を呼ばず待機し、UNKNOWN Commandを再実行候補として扱う。誤りは不整合状態での再開や復旧機会の喪失につながる|src/recovery/reconnect-reconcile.ts:232、src/recovery/reconnect-reconcile.ts:413、spec/requirements/09-interface-and-artifacts.md:123
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1250|残す|Cancel後の停止確認失敗で4回・5秒間隔の後PAUSEDを維持し、手動復旧確認まで受領を禁止する。失敗時に旧processと新Taskが競合し得る|src/recovery/reconnect-reconcile.ts:783、spec/requirements/07-conflict-and-gates.md:358、spec/requirements/13-decisions.md:84
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1380|残す|障害シナリオの誤設定や非loopback tunnelをphase実行前に拒否する。誤設定のまま実機ネットワーク操作へ進むことを防ぐ|tests/fixtures/awop-12-05-runner/scenario-entry.ts:168、tests/fixtures/awop-12-05-runner/scenario-entry.ts:342
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1459|未判定|FAKE phaseの呼出順と合成証拠だけを検証し、Runnerの切断・復旧は実行しない。削除可否には同じscenario入口の代替試験とfixture利用目的の照合が不足する|tests/fixtures/awop-12-05-runner/scenario-entry.ts:342、tests/fixtures/awop-12-05-runner/scenario-entry.ts:379
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1505|残す|macOS試験のloopback tunnelと変更対象remote経路を区別し、承認・経路一致・停止・復旧の順序を検証する。誤りは意図しない経路変更や偽の障害証拠につながる|tests/fixtures/awop-12-05-runner/scenario-entry.ts:393、tests/fixtures/awop-12-05-runner/macos-network-service-fault.ts:548
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1617|残す|HTTPS試験fixtureの不正設定をserver起動前に拒否する。意図しないlistenerや不正な試験条件を避ける|tests/fixtures/awop-12-05-runner/remote-https-control-plane.ts:126、tests/fixtures/awop-12-05-runner/remote-https-control-plane.ts:508
- ケース照合: CASE|tests/unit/awop-12-05-runner-faults.test.ts|1659|残す|loopback限定の試験serverと有効期間終了後のcloseを検証する。誤りはlistenerの残存や試験境界の逸脱につながる|tests/fixtures/awop-12-05-runner/remote-https-control-plane.ts:375、tests/fixtures/awop-12-05-runner/remote-https-control-plane.ts:555
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|21|残す|Git実行の失敗や例外を分類し、生の例外情報を返さない。誤分類は復旧判断やローカル情報保護に影響する|src/repository/task-worktree-git.ts:267、src/repository/task-worktree-lifecycle.ts:412
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|37|残す|Git statusの空白・NUL・削除・不正出力とhash失敗を区別する。内容差分の見落としはWorktree照合を誤らせる|src/repository/task-worktree-git.ts:157、src/repository/task-worktree-git.ts:205、spec/requirements/09-interface-and-artifacts.md:123
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|81|残す|Gitが返すpathがファイルまたは存在しない場合に失敗する。無効なWorktreeを実行対象として扱わない|src/repository/task-worktree-git.ts:292、src/repository/task-worktree-git.ts:325
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|90|残す|親環境に資格情報や実行時注入設定がある場合、明示的な子環境のみを構築する。漏えいと任意コード注入の防止に関係する|src/security/process-isolation.ts:285、src/execution/task-execution-gate-preparation.ts:228、spec/requirements/09-interface-and-artifacts.md:162
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|122|未判定|accessor付き環境入力を読み出さず拒否する合成ケース。通常の製品入力がaccessorを含み得る入口と代替試験の照合が不足する|src/security/process-isolation.ts:285、src/execution/task-execution-gate-preparation.ts:228
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|132|未判定|許可キーが欠落した場合と明示的undefinedの場合を区別する合成ケース。製品入力で後者が発生する条件と、失敗時の実害の照合が不足する|src/security/process-isolation.ts:285、src/execution/task-execution-gate-preparation.ts:228
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|141|残す|隔離policy生成時に資格情報キーを拒否し、発行済み境界からのpath逸脱を拒む。誤りは秘密やWorktree外へのアクセスにつながる|src/security/process-isolation.ts:443、src/security/process-isolation.ts:516、src/execution/task-execution-gate-preparation.ts:228
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|154|残す|Worktree無効化後のpolicy発行と既存policyのpath利用を拒否する。Cancel後の古い境界利用を防ぐ|src/repository/task-worktree-lifecycle.ts:115、src/security/process-isolation.ts:443、src/security/process-isolation.ts:516
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|166|未判定|環境の読み取り中にWorktreeが無効化される競合をProxyで作る。実製品の環境入力でこの再入が起きる入口と代替試験の照合が不足する|src/security/process-isolation.ts:443、src/execution/task-execution-gate-preparation.ts:228
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|175|残す|偽造境界、traversal、symlink、filesystem identity変更とCancelを拒否する。Worktree外アクセスや古い境界の利用を防ぐ|src/repository/task-worktree-lifecycle.ts:115、src/repository/task-worktree-lifecycle.ts:134、src/security/process-isolation.ts:516
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|199|残す|許可リストにHOME、Git、SSH、runtime注入キー等が指定された場合に拒否する。子processへの資格情報継承や実行環境改変を防ぐ|src/security/process-isolation.ts:285、src/execution/task-execution-gate-preparation.ts:228、spec/requirements/09-interface-and-artifacts.md:162
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|226|残す|不正な環境値や重複・不正な許可キーを拒否する。誤った設定から曖昧な子環境を発行しない|src/security/process-isolation.ts:285、src/execution/task-execution-gate-preparation.ts:228
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|241|残す|構築済み環境の検査で資格情報キーや不正値を検出しfail closedにする。露出した環境でのprocess起動を防ぐ|src/security/process-isolation.ts:318、src/security/process-isolation.ts:432
- ケース照合: CASE|tests/unit/awop-05-08-process-isolation.test.ts|291|残す|発行元を伴わない偽造policyをprocess開始境界で拒否する。形だけ整えた境界で隔離を迂回できる故障を防ぐ|src/security/process-isolation.ts:395、src/security/process-group.ts:328
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|55|残す|Task受領とは別のloopがCloseとDeleteを順にclaim・実行・配送する。配線不良ではRemote Cancelが進まない|src/runtime/remote-cancel-loop.ts:208、src/runtime/main.ts:880、spec/requirements/07-conflict-and-gates.md:333
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|136|残す|Revert Requestがopenの間は終端Resultを送らない。未統合のCancelを完了扱いにする故障を防ぐ|src/cancel/remote-cancel-finalizer.ts:465、spec/requirements/07-conflict-and-gates.md:333
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|206|残す|open Revert Requestのclaim期限切れ後に新しいclaimを用いる。古いclaimのまま進めると配送や状態遷移が拒否され得る|src/runtime/remote-cancel-loop.ts:220、tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:206
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|350|残す|Remote操作後のResult通知喪失で再接続し、状態を再観測してCloseを二重実行しない。通知喪失は実運用の通信障害で起こり得る|src/cancel/remote-cancel-finalizer.ts:493、src/cancel/remote-cancel-finalizer.ts:564、spec/requirements/01-overview.md:140
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|449|残す|実HTTP adapterを経由したClose・DeleteのclaimとResult配送を検証する。合成clientだけではwire上の配線不良を検出できない|src/cancel/remote-cancel-http.ts:475、src/cancel/remote-cancel-http.ts:603、src/runtime/remote-cancel-loop.ts:220
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|584|残す|永続的に拒否されたconfirmationを隔離し、次のclaimを塞がない。誤りは後続Remote Cancelの停止につながる|src/runtime/remote-cancel-loop.ts:117、src/cancel/remote-cancel-runtime-state.ts:318
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|669|残す|confirmation配送不能または不正応答ではpendingを保持し次のclaimを開始しない。誤って破棄すると確認が失われる|src/runtime/remote-cancel-loop.ts:117、src/cancel/remote-cancel-runtime-state.ts:292
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|705|残す|空pollの待機完了とabort時にlistenerを解放する。長時間動作でlistenerが蓄積するとresourceを消費する|src/runtime/remote-cancel-loop.ts:225、tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:705
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|749|残す|pending取得中またはclaim中に再接続した場合、旧commandを捨て新Sessionのclaimだけを実行する。古い指示の実行を防ぐ|src/runtime/remote-cancel-loop.ts:192、src/runtime/remote-cancel-loop.ts:208
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|806|残す|実行後からResult配送前のSession置換時、旧Sessionで送信・通知済み記録をしない。古い結果配送と未配送結果の消失を防ぐ|src/runtime/remote-cancel-loop.ts:147、src/runtime/remote-cancel-loop.ts:192
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|846|残す|pending検索中にabort、Runner identity変更、restore generation変更が起きた場合、claimと実行を止める。別identityで旧操作が進むことを防ぐ|src/runtime/remote-cancel-loop.ts:192、src/runtime/remote-cancel-loop.ts:208
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|882|残す|confirmationのoutbox取得中または送信済み確認中にSessionが無効化された場合、送信せずpendingを維持する。旧Session配送と確認の消失を防ぐ|src/runtime/remote-cancel-loop.ts:117、src/cancel/remote-cancel-runtime-state.ts:292
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|921|残す|旧Sessionで拒否されたconfirmationを隔離せず、新Sessionで再送する。Session交換による一時的拒否を恒久失敗と誤認しない|src/runtime/remote-cancel-loop.ts:130、src/cancel/remote-cancel-runtime-state.ts:318
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|968|残す|confirmation送信中にSessionが無効化されても成功応答を記録する。記録しないと成功済みの確認を重複配送し得る|src/runtime/remote-cancel-loop.ts:130、src/cancel/remote-cancel-runtime-state.ts:308
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|1004|残す|Result送信中のSession無効化後でも成功応答を通知済みとして記録する。成功済み配送の不要な再送を防ぐ|src/runtime/remote-cancel-loop.ts:147、tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:1004
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|1034|残す|実FinalizerのRemote観測中にSessionが無効化されるとJournalをSTARTEDのまま残す。観測未確定の操作を完了扱いにしない|src/cancel/remote-cancel-finalizer.ts:383、src/cancel/remote-cancel-finalizer.ts:533
- ケース照合: CASE|tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts|1074|残す|UNKNOWN Resultがstale拒否された後にRevert観測が変わっても、未通知結果を保持しmutationを再実行しない。通知喪失時の二重操作を防ぐ|src/cancel/remote-cancel-finalizer.ts:564、tests/integration/awop-07-12-r6-remote-cancel-loop.test.ts:1074
- CI定義の静的確認: package.json:23 のintegration globを .github/workflows/ci.yml:87 が実行する定義を確認した。今回テスト、実機操作、外部接続は実行していない。

## Findings

- 報告（未検証）: 固定コミットの対象宣言52行を各1回報告した。未判定は1459、122、132、166の4宣言。
- 報告（未検証）: 実機障害を起こすfixtureのテストは製品Runtimeそのものの故障試験ではないが、誤ったネットワーク操作や復旧失敗を防ぐ観測があるため、該当ケースを残すと判断した。
- 報告（未検証）: 1128行の合成timelineは製品のOFFLINE判定やprocess停止を検証していない。残す判断は同じ宣言内の製品heartbeat・lease送信検証に基づく。
- 報告（未検証）: 削除可能または統合後削除可能と結論した宣言はない。代替試験の同等性を十分に確認できない場合は削除を推奨していない。

## Follow-up

- 未判定の4宣言について、製品の環境入力の生成元と、FAKE scenario入口を検証する近接テストを追加照合する。
