# review-runner-conversation-transport-dec03k 実行Summary

- Task: review-runner-conversation-transport-dec03k
- Worker: slot-3
- Attempt: 0fb71f7b-0d92-4015-a96d-9867e3f41500
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-03T00:10:11.675Z

## 実行結果

旧版84ab9b8とRust版f25d5bcの会話HTTP、セッション認証、配送再送を静的に比較した。通常経路で到達する配送再送条件に差がある。一方、指定された旧exportすべての通常起動からの到達性と、セッション・プロトコルの全分岐の対応までは確認できていない。

## 変更Path

- なし

## 検証

- git show / git grep（指定コミットの対象ソースと呼出元）: 静的に確認。外部接続、認証値の利用、実行試験は行っていない。作業ツリーには既存差分があるため、比較は指定コミットを対象とした。
- 移行資料 runner-http-clients.tsv と runner-registration.md の該当箇所を参照: 会話HTTPの対応先とセッション接続に関する既存の局所試験記録を確認した。

## Findings

- 報告（未検証）: 【通常経路の動作差】旧 src/transport/conversation-transport-http.ts:480-539 の sendResult は、固定した結果とsession identityを使い、UNAVAILABLEだけを最大3回送信する。TIMEOUTは再送しない。Rust crates/awop-runner/src/runtime/installed_conversation.rs:479-492 は同じ結果を最大3回送るが、UnavailableとTimeoutの両方で再送する。HTTPのtimeoutは crates/awop-runner/src/transport/production.rs:258-271 でTimeoutに分類されるため、固定条件「最初の配送がtimeout、sessionは現行」の場合、旧版は1回、Rustは最大3回送信する。いずれもAI呼出し自体の再実行ではない。これは現行起動で到達する再送条件の差であり、機能消失とは区別する。
- 報告（未検証）: 【会話HTTPと任意認証】旧 conversation-transport-http.ts:316-344 は credentialReader、またはregistrationStateStoreとcredentialStoreFactoryの組を必須とし、416-465で常にBearer付きPOSTを行う。通常の構成元 src/runtime/remote-cancel-production-host.ts:1107-1122 も後者を渡す。Rust transport/production.rs:231-286 のconversation_postも登録状態・credentialを取得して必ずBearerを付ける。同ファイル:180-205の汎用HTTP関数にはOption認証があるが、会話の呼出元:289-347はconversation_postを使うため、会話に無認証構成がある根拠にはならない。両版ともclaimはversion、runnerId、sessionId、restoreGenerationを送り、startは最低30秒、401/403は認証、409はstale、408/425/429はunavailableに分類する。旧 post:453-459 は204を成功・undefinedとして返し、Rust conversation_post:279-285はInvalidResponseにするため、特に旧readApprovedPlanContext:592-611の公開戻り値には差がある。旧sendResultとclaimは後段でundefinedを不正扱いする。Rustは応答後に登録状態とcredentialの変化も検査する。
- 報告（未検証）: 【旧セッション・プロトコルの到達範囲と未完了】旧 transport-session.ts:81-136はauthority adapter、定数、型、rotation storeを再exportし、144のcreateRunnerTransportSessionは通常構成元 remote-cancel-production-host.ts:821-830から呼ばれる。connect:468-548はcredential検査後にsessionを確立し、validateMessage:353-401とauthorizeMessage:403-434はsession・generation・envelope・credential・scopeを検査する。credentialLifecycleとprojectScopeAuthorizationは同ファイル:829-842で必須で、任意認証ではない。旧 transport-session-protocol.ts の公開関数は isPlainRecord:54、hasOwnDataProperty:67、readOwnValue:76、hasOnlyKeys:87、parseProtocol:106、parseOrigin:111、parseSupportedSchemaVersions:125、parseSessionId:150、parseMessageKind:157、parseScope:164、parseLeaseInput:194、parseEnvelope:223、requiredEnvelopeIdentifierPresent:231、parseMessage:251、createHeartbeatMessage:351、createCliAvailabilityReportMessage:386、operationForKind:426。型はInputRecord:38とParsedMessage:40。parseMessageはheartbeatとavailabilityを特別扱いし、その他はscopeを要求する。これらはsessionおよびtask ingressなどの内部利用者から参照されるが、各exportの通常起動からの到達性とRust側の全分岐対応は未確定。Rust transport/session.rs:80-155は接続時のcredential検査を持ち、通常会話はruntime/installed_conversation.rs:400-410からclaimされる。旧HTTPの公開値は7種類のエラー定数:47-60、配列:62、型:71・92、factory:316で、factoryは前記通常構成から到達する。

## Follow-up

- 残りの調査として、旧 transport-session.ts の各再export・返却APIと protocol.ts の各exportについて、通常起動の呼出連鎖およびRust対応分岐を個別に確定する。
- 旧204応答が承認済み計画の実際の呼出元でどの結果になるか、および保存済み結果のsession更新後の再配送を、指定コミットの呼出連鎖と移行資料で追加確認する。
