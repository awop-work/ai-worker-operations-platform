# test-case-audit2-runner-conversation-and-command-replay 実行Summary

- Task: test-case-audit2-runner-conversation-and-command-replay
- Worker: slot-1
- Attempt: 034613c3-782b-4951-baf1-dec613bb63b7
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T02:11:55.812Z

## 実行結果

指定された39宣言を静的に照合した。37件は残し、2件は削除可能と判断した。RunnerのHEADは指定コミットと一致した。仕様リポジトリは指定されたrequirementsの現在の内容を参照した。テストや実Appは実行していない。

## 変更Path

- なし

## 検証

- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|74|残す|無効設定、供給Host、部分構成の選択を誤ると会話が意図せず起動するか起動できない。|runner:src/runtime/remote-cancel-production-host.ts:1010,1044; runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:819: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|125|残す|設定の二重指定やundefinedへのフォールバックで誤ったCLIや意図判定先が選ばれると、会話が誤った構成で実行される。|runner:src/runtime/remote-cancel-production-host.ts:838,854: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|165|削除可|getterの読取順・回数、receiver、getter例外の伝播は人工的なポート観測であり、この宣言から利用者に影響する故障を特定できない。通常の組み立てと不完全構成は別ケースで確認する。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:74,819; runner:src/runtime/remote-cancel-production-host.ts:1010,1081: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|553|残す|複数Repositoryの仕様案を再送するとき、案の内容と影響範囲が保たれ、承認やTask作成が勝手に進まないことが必要。606は汎用メッセージの再接続でこの案を扱わない。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:568,591,606; spec:requirements/03-request-contract.md:177,193: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|606|残す|Session変更後に同一会話操作を再送したとき、保存結果を再利用できなければSupervisorが再実行される。553は同一Sessionでの再生成Hostを扱う。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:633,649; spec:requirements/03-request-contract.md:80,82: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|672|残す|CLI shellの実入口とWeb配送が同じ起動済みSupervisorへ接続されないと、片方の入口で会話できない。819は別のCLI操作経路を組み立てる。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:695,730,736; spec:requirements/03-request-contract.md:70,72: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|751|残す|結果配送時の認証拒否を成功扱いすると、失効後の会話が正常完了したように見える。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:776,798; spec:requirements/05-local-runner.md:143: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|819|残す|インストール構成のCLIで質問回答から承認・初期計画を通し、Web結果と永続状態を共有できないと利用者の会話経路が途切れる。1140は認証HTTP経由の別構成を検証する。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:1073,1085,1117,1140; spec:requirements/03-request-contract.md:70: 静的照合
- CASE|tests/integration/awop-09-21-c3-runner-conversation.test.ts|1140|残す|デフォルト構成の認証付きclaim・配送、CLI/Web再送、intakeのRepository選択が壊れると重複AI実行や誤った作業場所へのアクセスが起きる。819はこのHTTP配送経路を通さない。|runner:tests/integration/awop-09-21-c3-runner-conversation.test.ts:1209,1216,1323,1382,1397; spec:requirements/03-request-contract.md:70,82: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|34|残す|明示的な仕様置換を競合と誤判定すると不要なHuman Gateを設け、既存Contractの見直しが進まない。|runner:src/runtime/specification-intent-supervisor.ts:514,527; spec:requirements/12-acceptance-scenarios.md:41: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|46|残す|独立した矛盾とMapの根拠が揃った依頼を変更扱いすると、競合する新Taskが誤って進む。|runner:src/runtime/specification-intent-supervisor.ts:392,514,546; spec:requirements/12-acceptance-scenarios.md:41: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|60|残す|意図不明時に質問せず分類すると、依頼者の意図と異なる仕様処理に進む。近い会話テストは質問・回答配送を確認するが、この選択肢と提案内容全体を確認しない。|runner:src/runtime/specification-intent-supervisor.ts:451,463; runner:tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:69; spec:requirements/12-acceptance-scenarios.md:41: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|76|残す|Mapが対象を裏付けない場合に独立競合を確定すると、根拠不足で新Taskを止める。103はMap Versionの不一致を扱う。|runner:src/runtime/specification-intent-supervisor.ts:392,514,562; runner:tests/unit/awop-09-21-c13-specification-intent.test.ts:103: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|92|残す|未承認Contractへの置換を既存仕様の変更として確定すると、存在しない承認済み基準で再計画する。|runner:src/runtime/specification-intent-supervisor.ts:514,527; spec:requirements/12-acceptance-scenarios.md:41: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|103|残す|Contractと異なるMap Versionを根拠に競合を確定すると、古い構造に基づいて新Taskを止める。115はVersion ID自体の欠落を扱う。|runner:src/runtime/specification-intent-supervisor.ts:405,415,521; runner:tests/unit/awop-09-21-c13-specification-intent.test.ts:115: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|115|残す|承認ContractのMap Version ID欠落時に競合を確定すると根拠を照合できない。会話テストも未確定を確認するが、判定根拠とHuman Gate抑止の詳細は確認しない。|runner:src/runtime/specification-intent-supervisor.ts:405,417; runner:tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:157,198: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|131|残す|確定した独立競合の提案や根拠がControl Plane向けpayloadから欠けると、後続の判断に誤った内容を渡す。46は判定自体を確認する。|runner:src/runtime/specification-intent-supervisor.ts:483,578; runner:tests/unit/awop-09-21-c13-specification-intent.test.ts:46: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|144|残す|質問後にMap根拠が不足した場合、回答だけで競合を確定すると古い証拠を使う。会話テストの正常回答は不足根拠を再確認しない。|runner:src/runtime/specification-intent-supervisor.ts:591,615; runner:tests/integration/awop-09-21-c13/specification-intent-conversation.test.ts:112: 静的照合
- CASE|tests/unit/awop-09-21-c13-specification-intent.test.ts|165|残す|別Requestの古い回答や秘密候補を含む入力を受け入れると誤判定または後続出力への漏えいにつながる。|runner:src/runtime/specification-intent-supervisor.ts:254,368,591; spec:requirements/03-request-contract.md:78: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|69|残す|Workflow結果の読取中にSessionまたは復元世代が変わると、成功・読取失敗のいずれでも古い結果を確定せずUNKNOWNを維持する必要がある。一般的なeffect拒否のテストはこの非同期読取競合を通らない。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:89,101; runner:tests/unit/awop-05-06-crash-recovery-faults.test.ts:246; runner:src/execution/runner-task-ingress.ts:429: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|113|残す|同じ操作の同時受付でJournalの予約を二重に保存すると、後続effectの重複実行につながる。193はeffect回数を確認するが受付の書込回数を確認しない。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:116,193; runner:src/journal/operation-journal.ts:584,590: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|128|残す|不正な操作ID、digestまたは実行識別子を受付すると、永続記録や外部effectが正しい操作に対応しなくなる。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:129,139; runner:src/journal/operation-journal.ts:584,590: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|149|残す|完了済み操作の再送時に保存結果や通知状態が変わると、誤った結果の再通知や不要なJournal更新が起きる。193は同時effectの回数が中心。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:161,176,193; runner:src/journal/operation-journal.ts:536: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|193|残す|同一操作の同時再送でeffectが二重実行されるとGit等の副作用が重複する。113は予約のみでeffectを実行しない。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:113,206; spec:requirements/12-acceptance-scenarios.md:310: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|232|削除可|effectの途中でJournalの公開メソッドを差し替え、receiverと内部呼出順を検査するケースで、製品経路に途中差替えの利用は見当たらない。受付・単一実行・結果永続化は193と149で別途検証する。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:149,193,238,247; runner:src/journal/operation-journal.ts:590; runner:tests/unit/initial-analysis/runner.test.ts:333: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|271|残す|同じ操作IDで異なるdigestが届いたとき既存記録を変更すると、別の操作を同一操作と誤認する。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:280; runner:src/journal/operation-journal.ts:556; spec:requirements/12-acceptance-scenarios.md:310: 静的照合
- CASE|tests/unit/awop-05-06-idempotent-receive-replay.test.ts|288|残す|Execution、Sessionまたは復元世代が変わった後に古い結果を返すと、失効した実行結果が現在の処理に混入する。|runner:tests/unit/awop-05-06-idempotent-receive-replay.test.ts:310; runner:src/journal/operation-journal.ts:549,557; spec:requirements/12-acceptance-scenarios.md:227: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|17|残す|Authorityのinspect応答が遅延中にAVAILABLEになると、失効の確認前に保護操作を許す。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:30; runner:src/credentials/credential-lifecycle.ts:781,1224; spec:requirements/05-local-runner.md:137: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|48|残す|更新Credentialのverifyや失効確定ACK前に利用可能とすると、AuthorityとKeychainの状態が不一致のまま操作を許す。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:65,72,85; runner:src/credentials/credential-lifecycle.ts:857,977: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|91|残す|更新Credentialのverify失敗時にKeychain更新やFinalizeを続行すると、未検証Credentialに切り替わる。117はKeychain更新後のFinalize失敗。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:97,110,117; runner:src/credentials/credential-lifecycle.ts:857: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|117|残す|Keychain更新後のFinalize失敗を成功扱いすると、旧Credential失効の未確定状態で操作を許す。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:123,136; runner:src/credentials/credential-lifecycle.ts:977: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|142|残す|期限切れの保留rotationを終了処理するACK前に境界を離れると、不確定なCredentialを再利用し得る。48は通常Finalizeの待機。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:148,154,167; runner:src/credentials/credential-lifecycle.ts:835: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|174|残す|renew中に並行inspectが古い状態を反映すると、Finalize前にAVAILABLEが見える。48は単独renewの待機を扱う。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:188,196; runner:src/credentials/credential-lifecycle.ts:81,1224: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|213|残す|同時renewが別々にrotationを実行するとKeychainとAuthorityの更新が競合する。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:223,232; runner:src/credentials/credential-lifecycle.ts:1237: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|240|残す|inspect待ちの不正renew入力をAVAILABLEのno-opとして受理すると、不正な更新要求を正常状態として扱う。394は有効入力の各状態を扱う。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:253,266,394; runner:src/credentials/credential-lifecycle.ts:800,809: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|280|残す|renewのFinalize中に再認証が進むと、置換済みCredentialの重複書込みやrotation競合が起こる。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:296,305; runner:src/credentials/credential-lifecycle.ts:81,1262: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|317|残す|再認証の復元世代保存前に後続認可を実行すると、古い世代で操作を許すか完了結果が後続操作の状態に汚染される。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:324,330,339; runner:src/credentials/credential-lifecycle.ts:81,1262; spec:requirements/12-acceptance-scenarios.md:227,233: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|351|残す|Authorityのtimeoutやキャンセル例外にCredentialや応答情報が含まれる場合、失敗をPAUSEDに保ち秘密を返さない必要がある。91は通常のErrorを扱う。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:91,354,376; runner:src/credentials/credential-lifecycle.ts:857: 静的照合
- CASE|tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts|394|残す|待機中の有効renewは、実行時の利用可能性・期限切れ・保留復旧で処理を分ける必要があり、誤ると不要なrotationや期限切れCredentialの利用が起きる。240は不正入力を扱う。|runner:tests/unit/awop-05-03-credential-lifecycle/async-gates.test.ts:240,395,438; runner:src/credentials/credential-lifecycle.ts:800,820: 静的照合

## Findings

- 報告（未検証）: 削除可能とした2件は、利用者に影響する故障条件を示せない人工的な内部観測を主眼とする。削除後も、それぞれ記載した既存ケースで通常の構成または受付・実行・永続化を確認できる。
- 報告（未検証）: 残す判定は、対象ケースの条件と近いケースの差を比較した結果であり、全リポジトリに重複が存在しないことを証明するものではない。
- 報告（未検証）: package.json:15-23では通常のnpm testはunit系のみを実行し、integrationは別コマンドである。.github/workflows/ci.yml:73-87ではintegrationも実行される。

## Follow-up

- なし
