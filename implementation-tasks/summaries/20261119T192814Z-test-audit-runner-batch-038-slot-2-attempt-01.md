# test-audit-runner-batch-038 実行Summary

- Task: test-audit-runner-batch-038
- Worker: slot-2
- Attempt: db923302-f792-4294-a586-f90dc848415b
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T19:28:14.769Z

## 実行結果

静的調査: 対象は21宣言・Node test登録21件。宣言内のループは追加のtest登録ではない。主分類はA 21、B/C/D/E/F/U 各0。Aは列挙された複合シナリオ全体としての判断であり、全assertionの不可分性や他テストとの重複がないことを意味しない。実行・価値は別軸で、実行対象にも低価値・重複assertionがあり得る。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的確認: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象testおよび関連要件・Ticket: 実行経路と21宣言を確認。テスト実行なし。
- 静的検索: tests内の関連reason・retry定数: 部分重複を確認。ケース全体のB/E相当の代替は立証していない。

## Findings

- 報告（未検証）: 実行経路: package.json:15,21-23はTypeScriptをコンパイルしtests/unit/*.test.jsをnode --testで収集。tsconfig.test.json:2-8はtests/**/*.tsを含み、.github/workflows/ci.yml:72-76はcompileとunitを実行。前段のcheckout・依存インストール等が成功することが条件で、CI結果自体は未確認。対象にskip/条件付き登録なし。Dと断定する根拠なし。
- 報告（未検証）: 判定基準: spec/requirements/05-local-runner.md:102-125、spec/requirements/09-interface-and-artifacts.md:123、spec/implementation-tasks/05-local-runner/tickets/AWOP-05-09-C2-reconnect-reconcile-resume.md:29-53、同R1:41-47、同R2:46-51。各ケースのAは重要な契約上の異なる入力・結果・障害を少なくとも一つ検出するという評価。完全な代替の立証がないものをBにしない。
- 報告（未検証）: runner/tests/unit/awop-05-09-reconnect-reconcile.test.ts:167 A — Worktree recordとbindingの同一性検証。正常、各6フィールドの不一致、および任意binding IDの一致・相違・片側欠落を検査。関数レベルながら再開時のrepository identity境界を検出。
- 報告（未検証）: 同:262 A — Checkpoint不在でも非終端JournalならWAITING/JOURNAL_MISMATCH、受領不可。ループ入力STARTED、UNKNOWNの2回。空状態と誤認したIDLEを防ぐ。
- 報告（未検証）: 同:282 A — Checkpoint/Journal不在時、fresh-state証明なしはDEPENDENCY_UNAVAILABLE、ACTIVE証明はRECOVERY_STATE_PRESENTでWAITING。2シナリオの安全復旧境界。
- 報告（未検証）: 同:317 A — 照合開始前に閉鎖されたingressのgetter、AVAILABLE拒否、availability port未呼出しと閉鎖維持。R2:40-43が明示する開始前迂回防止。
- 報告（未検証）: 同:341 A — transport例外後とremote UNCONFIRMED待機中のingress・AVAILABLE fence、それからOBSERVEDで再接続成功し受付再開する一連の復旧。内部ループではなく逐次3回の接続。
- 報告（未検証）: 同:412 A — 正常再接続時のRunner維持、Session/Execution/Claim/Lease更新、Command/Test候補と未確認外部操作分離、停止呼出し、異なるgenerationのResult拒否と現行Result受理。複数契約を1ケースで検出。
- 報告（未検証）: 同:463 A — resume権限応答のleaseId欠落でWAITING/EXECUTION_ID_UNAVAILABLEかつ受領不可。タイトルは複数bindingを示すが実際の否定入力はleaseId欠落のみ。
- 報告（未検証）: 同:482 A — 別旧session、異なるbase Git、異なるdigest、接続先の旧restore generationをそれぞれWAITINGにする4シナリオ。base不一致の観測にはdigestもないため単一原因の分離は不十分。
- 報告（未検証）: 同:543 A — 復元後新generationでresumeする際、停止Portには旧generation、execution authorityには新Sessionと新generationを渡す。復旧時identityの境界。
- 報告（未検証）: 同:588 A — stale previousExecutionIdと先行するrequest generationの不一致をそれぞれWAITINGにし、execution authority呼出しゼロ。ループ2入力。
- 報告（未検証）: 同:607 A — 部分Worktree {taskId}、裸の{status:MATCH}、bindingを削除した完全recordの3入力をWORKTREE_MISMATCHで拒否。前2つは宣言内ループ。
- 報告（未検証）: 同:637 A — Worktree lookup失敗でresumeとfinalizerをfenceし、cancel失敗時は上限まで試行後PAUSED、finalizerと受付を禁止。lookupとcleanupの二つの障害を同一登録で検出。
- 報告（未検証）: 同:670 A — malformed Journal、execution identity不一致、list例外について、それぞれJOURNAL_INVALID/MISMATCHでWAITING。破損や別identityを空とみなさない。
- 報告（未検証）: 同:701 A — 旧Executionの有効なSUCCEEDED Journalを無視し、現Checkpointから次ExecutionへRESUMED、Journal EMPTYと候補の出所を確認。R1:64-68の履歴互換・復旧。
- 報告（未検証）: 同:739 A — remote observer欠落、例外、MALFORMED、UNCONFIRMEDの4入力で期待理由によりWAITING、execution authority未呼出し。欠落/例外はREMOTE_OBSERVATION_UNAVAILABLE、後2者はREMOTE_OPERATION_UNCONFIRMED。
- 報告（未検証）: 同:792 A — cancel停止失敗の固定回数・遅延、再接続による自動再実行なし、明示retry後の重複cancelなし、確認とAVAILABLE失敗後のfence維持、AVAILABLE成功時解除。spec/requirements/05-local-runner.md:102-104の重要な一連の状態遷移。定数比較だけでは定数値誤りを検出しないが、別途tests/unit/awop-12-05-runner-faults.test.ts:1250-1310は4回と5000msを実数で検査。後者は本ケースの再接続反復・availability失敗の全assertionを代替すると未確認。
- 報告（未検証）: 同:902 A — cancel前のPAUSED availability port失敗でcleanup失敗段階AVAILABILITY_PAUSE、attemptゼロ・stop未呼出し、明示PAUSED操作も失敗。失敗を成功扱いしない境界。
- 報告（未検証）: 同:929 A — retry間隔のsleep例外時、2回目のstopを行わずPAUSED/RETRY_INTERVAL、attempt 1。固定待機を飛ばす危険を検出。
- 報告（未検証）: 同:958 A — Checkpoint GitがUNKNOWNなら新Executionを作成せずWAITING、復旧手順コードと有限・凍結・非空labelを検証。複数assertionのうち凍結などは重要なfenceとは別に評価可能。
- 報告（未検証）: 同:995 A — checksum改竄とSTORAGE_INVALIDの2入力でWAITING、異なる理由、復旧手順と受領停止・authority未呼出し。checksum部分はtests/unit/awop-12-05-runner-faults.test.ts:1190-1220が同じ改竄・reason・手順・authority未呼出しを検出するが、STORAGE_INVALIDとfreeze/labelまで同じと確認できず、ケース全体をBとはしない。
- 報告（未検証）: 同:1039 A — 空の正常fresh stateはIDLEになる対照の後、VALID checkpointがnull、欠落、空object、getPrototypeOfで例外を投げるProxyの4入力でWAITING、ingress/finalizer閉鎖、fresh-state照会なし。壊れたVALIDを空状態扱いしない。
- 報告（未検証）: ループ展開の詳細: :170の6フィールドはprojectId/repositoryId/runnerId/ownerUserId/normalizedRemote/baseBranch。:262の2状態、:588の2組、:607の2部分観測、:739の4 remote、:995の2 checkpoint、:1047の4 VALIDは全て既存test関数内の逐次反復で、生成test名・追加登録はない。各反復は最初の失敗で後続を実行しない。
- 報告（未検証）: 基準Snapshotは提供されたgit statusの先頭commit ceec19cと整合するが、独立したHEAD全hash・作業ツリーの現在状態はツール制約上未検証。後続変更の証拠は今回確認していない。分類は静的調査に基づき、全リポジトリの同等ケースを網羅的に証明したものではない。

## Follow-up

- なし
