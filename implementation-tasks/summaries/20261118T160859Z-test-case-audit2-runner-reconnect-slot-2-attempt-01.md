# test-case-audit2-runner-reconnect 実行Summary

- Task: test-case-audit2-runner-reconnect
- Worker: slot-2
- Attempt: cd37c090-af12-4218-acbc-a7ff0cedb0b4
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-18T16:08:59.895Z

## 実行結果

固定コミット 8b19f239580201c5b686fb65d7850c9439cbde6f の指定23宣言を、仕様、テスト本体、Runnerの実行経路と照合した。21件は残し、2件は削除可能と判断した。削除可否は宣言単位の判定であり、ファイルは変更していない。

## 変更Path

- なし

## 検証

- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|167|残す|Worktree本体とbindingのRepository等が食い違う場合、別Repositoryの記録を復旧対象として扱う危険がある。616はbinding欠落を扱い、各フィールドの不一致を代替しない。|src/recovery/reconnect-reconcile-evidence.ts:343,389; src/recovery/reconnect-reconcile.ts:312; requirements/09-interface-and-artifacts.md:123: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|262|残す|CheckpointがなくてもJournalに未完了操作が残ると、新規Taskを受けて不確定な操作と競合し得る。282はJournalが空のケース。|src/recovery/reconnect-reconcile.ts:250,424,446; requirements/09-interface-and-artifacts.md:121: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|282|残す|CheckpointとJournalが空でも永続状態の空確認が欠落またはACTIVEなら、IDLEにすると既存処理と新規Taskが競合し得る。262は未完了Journalを検査する別条件。|src/recovery/reconnect-reconcile.ts:250,458; requirements/05-local-runner.md:58: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|317|削除可|必須ingressを渡さない構築時の例外だけを検査する。実製品のfactoryは実際のingressを必ず注入し、型付き契約でも必須であり、復旧中のフェンス動作は326と350が検証する。これらを代替として維持できる。|src/runtime/main.ts:141,151; tests/unit/awop-05-09-reconnect-reconcile.test.ts:326,350: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|326|残す|既に受領停止中のingressでreconcilerを構築した直後、照合前にAVAILABLEへ移ると新規Taskを早期受領し得る。350は再接続開始後の障害を扱う。|src/recovery/reconnect-reconcile.ts:142,144,1087; src/runtime/main.ts:141; requirements/05-local-runner.md:58: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|350|残す|接続失敗やRemote未確認から再試行する間に受領を開くと、不確定な外部操作が残る状態でTaskを受け得る。成功後にだけ解除する遷移も検査する。|src/recovery/reconnect-reconcile.ts:354,389,966; requirements/09-interface-and-artifacts.md:121: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|421|残す|観測一致後に旧processを停止し、新Session・Executionと候補を返す正常経路が壊れると安全な再開やResultの識別ができない。失敗系だけでは正常復旧を証明できない。|src/recovery/reconnect-reconcile.ts:324,339,375,392; requirements/12-acceptance-scenarios.md:93: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|472|残す|再開認可のLeaseが欠ける場合にExecutionを受け入れると有効な占有を証明できない。421は完全な認可応答の正常系。|src/recovery/reconnect-reconcile.ts:375,381; tests/unit/awop-05-09-reconnect-reconcile.test.ts:421; requirements/03-request-contract.md:60: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|491|残す|旧Session、古い復元世代、Gitのbaseまたは内容不一致を見逃すと、誤ったローカル状態から再開し得る。597は旧Executionと要求世代の不一致を扱う。|src/recovery/reconnect-reconcile-journal.ts:360,372; src/recovery/reconnect-reconcile.ts:334; requirements/09-interface-and-artifacts.md:123: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|552|残す|Restore後は旧processの停止に旧世代、新しい認可に新Session世代を使う必要がある。世代を混同すると旧処理の停止対象や新Executionの認可が誤る。491は古い世代の拒否であり正の遷移ではない。|src/recovery/reconnect-reconcile.ts:293,324,375; requirements/13-decisions.md:34: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|597|残す|要求の旧Executionまたは復元世代がCheckpointと異なる場合、別の実行を再開して二重実行や旧状態の利用につながり得る。認可呼出し前に停止することを検査する。|src/recovery/reconnect-reconcile-journal.ts:354,366; src/recovery/reconnect-reconcile.ts:277,375; requirements/03-request-contract.md:60: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|616|残す|部分的なWorktree観測やbinding欠落を一致と見なすと、Taskに対応する作業領域を証明できないまま再開し得る。167は完全なレコード内のbinding不一致を扱う。|src/recovery/reconnect-reconcile-evidence.ts:343,359,374; src/recovery/reconnect-reconcile.ts:478; requirements/05-local-runner.md:119: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|646|残す|Worktree取得または取消記録が失敗した場合に再開・cleanup成功を返すと、対象を確認できないまま処理や新規受領を許し得る。616は取得成功時の不完全な値を扱う。|src/recovery/reconnect-reconcile.ts:312,869; requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|679|残す|Journal破損、読取失敗、非終端の別Execution記録を空と扱うと、未確定操作を見落として再実行し得る。710の終端済み旧記録とは状態が異なる。|src/recovery/reconnect-reconcile.ts:536,560,570; requirements/09-interface-and-artifacts.md:121: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|710|残す|同じTaskの過去Executionに終端Journalが残る通常の複数回再開で、その記録まで不一致として拒否すると安全な復旧が永久に停滞する。679は非終端記録の拒否。|src/recovery/reconnect-reconcile.ts:565,570; requirements/05-local-runner.md:119: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|748|残す|未確認の外部操作がありRemote観測が欠落、失敗、不正または未確認のときに認可を進めると、Git操作を重複させ得る。350は未確認状態からの受領フェンスを中心に扱う。|src/recovery/reconnect-reconcile.ts:354,625; requirements/09-interface-and-artifacts.md:121: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|801|残す|Cancel cleanupの停止失敗後に再接続で自動的に試行を繰り返したり、明示再試行と完了確認前に受領を開いたりすると、旧processと新Taskが競合する。統合テストも近いが、この宣言は再接続の反復とAVAILABLE遷移失敗も検査する。|src/recovery/reconnect-reconcile.ts:776,1087; tests/integration/awop-12-05-runner-faults.test.ts:924; requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|911|残す|cleanup開始時のPAUSED反映が失敗した際に成功を返すと、中央の可用状態とローカル整理の状態が食い違う。801は後のAVAILABLE反映失敗であり異なる段階。|src/recovery/reconnect-reconcile.ts:766; tests/unit/awop-05-09-reconnect-reconcile.test.ts:829; requirements/07-conflict-and-gates.md:362: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|938|残す|cleanup再試行の待機が失敗した際に直ちに次を実行すると、規定された5秒間隔が守られない。801は待機成功時の回数を検査する。|src/recovery/reconnect-reconcile.ts:800,903; requirements/07-conflict-and-gates.md:360: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|967|残す|CheckpointのGit状態がUNKNOWNのとき、新Executionを作成すると作業領域との一致を証明できないまま再開する。491は既知のGit状態同士の不一致。|src/recovery/reconnect-reconcile.ts:308; src/recovery/reconnect-reconcile-evidence.ts:94; requirements/09-interface-and-artifacts.md:123: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|1004|残す|Checksum不一致または保存データ不正を復旧可能なCheckpointと扱うと、改変・破損した状態から再開する。WAITINGと復旧手順を検査し、1060の不正なVALID応答とは異なる。|src/recovery/reconnect-reconcile.ts:228,243; src/recovery/checkpoint.ts:545; requirements/09-interface-and-artifacts.md:123: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|1048|削除可|偽装された例外名とcodeを付けた依存先例外がDEPENDENCY_UNAVAILABLEになることだけを検査する。実Checkpoint storeは読取結果を構造化状態として返し、例外名による破損分類は製品経路の契約ではない。例外は共通catchでWAITINGとなり、実際の破損は1004が検査する。|src/recovery/reconnect-reconcile.ts:222,239; src/recovery/checkpoint.ts:545,573; tests/unit/awop-05-09-reconnect-reconcile.test.ts:1004: 静的照合
- CASE|tests/unit/awop-05-09-reconnect-reconcile.test.ts|1060|残す|読取portがVALIDと不正なCheckpointを返した場合、EMPTYに誤分類するとfresh-state確認を経て受領とFinalizerを開き得る。1004は明示的な破損結果とchecksum不一致を扱い、誤ったVALIDからのIDLE防止を代替しない。|src/recovery/reconnect-reconcile.ts:228,242,250; tests/unit/awop-05-09-reconnect-reconcile.test.ts:1004; requirements/05-local-runner.md:58: 静的照合

## Findings

- 報告（未検証）: 製品経路では、Runnerのmain factoryが実際のTask ingressをreconcilerへ接続し、production hostはIDLEまたはRESUMEDの結果まで可用性の安全ゲートを閉じる。参照: src/runtime/main.ts:141、src/runtime/remote-cancel-production-host.ts:1646。
- 報告（未検証）: 近接するテストと製品経路を静的に比較した。テスト実行、隔離環境の準備、外部サービス接続は行っていない。

## Follow-up

- なし
