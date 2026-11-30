# test-audit-runner-batch-029 実行Summary

- Task: test-audit-runner-batch-029
- Worker: slot-1
- Attempt: 272adadd-f7e5-4542-b4b7-b39221594e67
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:37:24.439Z

## 実行結果

静的監査の結果、対象は13宣言・登録時13ケース。主分類はA 11、U 2、B/C/D/E/F各0。ケース単位の分類であり、一部のアサーションには低価値の実装詳細が混在する。テスト実行やファイル変更は行っていない。

## 変更Path

- なし

## 検証

- 静的確認: 対象テスト、fixtures.ts、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連要件・Ticket・関連テストを閲覧: 13宣言、13登録ケースを確認。実行は禁止されているため未実施。

## Findings

- 報告（未検証）: 共通根拠: specのimplementation-tasks/05-local-runner/tickets/AWOP-05-05-C0-transport-session.md:18,20-30,59-65,80-96は注入境界、認証済みversion付き接続、再接続時の新Session、旧Command/Result拒否を要求する。requirements/05-local-runner.md:121,139も再接続時の新SessionとHTTPS/WSSを規定する。以下のパスはrunner相対。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:16 — A: Session identity requires the same Runner, Session and restore generation。同一identityはtrue、Runner変更・Session変更・restore generation変更は各false。for内の3値はそれぞれrunner-other、session-other、generation 2であり、テスト登録を増やさない。:26-37のProxyによるrunnerId読み取り順序の厳密一致は、identity比較の正しさとは別のC相当の実装詳細で、ケース全体のAとは区別する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:40 — A: connects over HTTPS and negotiates the shared schema version。CONNECTED、https、schema 1、Runner/Session/generation、現在Session、credential検査とconnector要求を照合する。偽connector境界の接続契約であり、実際のHTTPSやwire交渉の検証ではない。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:63 — A: supports WSS through the same injected transport boundary。WSS指定が接続結果とconnector要求に伝播することを検出する。実WSS通信の確立は検証しない。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:75 — A: does not promote a Session before asynchronous credential inspection completes。inspectionを保留中はconnector要求なし・未接続、解放後は接続済みを確認し、認証検査前の発行を検出する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:93 — A: does not issue a Session when credential inspection is unavailable。利用不可でCREDENTIAL_UNAVAILABLE相当メッセージ、connector要求なし、未接続を確認する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:105 — A: an untrusted credential exception retires the Session and is not classified by its fields。偽のname/codeを持つ例外でも認証拒否の安全なメッセージとなり、既存Sessionが切断、channelが閉鎖され、新しい要求が出ないことを確認する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:122 — U: an untrusted connector exception retains the previous Session。偽のscope-denied例外を一般接続失敗へ変換し、既存Sessionとchannelを維持することを確認する。安全な例外処理には価値があるが、connector例外時の旧Session維持が正式な回復契約か、この調査では確定できない。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:138 — U: a connector's explicit rejection retains the previous Session。明示PROJECT_SCOPE_DENIEDを返す再接続で、対応メッセージと旧Session・未閉鎖channelを確認する。:122とは偽例外と明示拒否で入力境界が異なるためBにはしない。Project権限喪失後の処理停止を要求するTicketとの関係を含め、旧Session維持の意図は未確認。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:154 — A: an unknown connector rejection is not used as an error message or classification。未知のconnector拒否値を一般接続失敗メッセージに正規化し、未接続のままとする。不信な詳細の露出防止を検出する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:162 — A: reconnection promotes a new Session and invalidates old Command and Result frames。2つの異なるSession、旧channel閉鎖、previousSessionId、旧SessionへのCommand/Result拒否、現Session維持、再検査を確認する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:185 — A: rejects an unsupported negotiated schema and closes the candidate channel。connector応答のschema 2を拒否し、未接続かつ候補channelを閉じる。message-authorization.test.ts:108-118のschema 2は接続後のCommand envelopeであり、交渉応答境界・channel解放とは異なるのでBではない。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:197 — A: closes a candidate channel when the handshake response is malformed。principalを欠く偽応答（fixtures.ts:147-157）に対する一般接続失敗、channel閉鎖、未接続を確認する。
- 報告（未検証）: tests/unit/awop-05-05-transport-session/connection-and-handshake.test.ts:209 — A: rejects malformed protocol and insecure origins before opening a channel。コンストラクタにtcpとhttp originを別々に渡し、それぞれ非対応protocol・無効originのメッセージで同期拒否されることを確認する。connector要求数自体の明示アサーションはない。
- 報告（未検証）: 登録パラメータ: 動的なtest登録・test.eachはなく、13個の直書きtest宣言が13ケースを登録する。:19-25の3要素ループは1ケース内のassertion反復であり、各反復が独立ケースとして報告されるわけではない。その他の複数assertionも同一ケース内。
- 報告（未検証）: 実行経路: tsconfig.test.json:4-8がtests/**/*.tsをコンパイル対象とし、package.json:21-22のunit glob .test-dist/tests/unit/*/*.test.jsが対象に一致する。.github/workflows/ci.yml:17-20,72-76ではself-hosted macOS ARM64 jobがcompile後にunitを実行する。前段失敗やrunner不在による実行不能はあり得るが、対象固有の常時不成立条件やskipは静的には見当たらない。実行状態と価値は独立し得るため、CI収集対象であることだけではAを意味せず、Dの証明にもならない。
- 報告（未検証）: 証拠の限界: transportError helperはエラー型のErrorとmessageを検査するがcode自体は検査しない（tests/unit/awop-05-05-transport-session/fixtures.ts:352-375）。fake境界による検証で実ネットワーク保証は含まない。B/Eに必要な同一入力・観測結果・故障を持つ代替は確認しておらず、Fを判断する互換性・動的参照の網羅調査も行っていない。
- 報告（未検証）: 基準commitは依頼でceec19caf5a86c11c8bd5c9709473338aa5586aeと指定され、提供された開始時git statusの先頭commitはceec19cで一致する。現時点のHEADや作業差分は別途検証していないため、後続変更がないことまでは保証しない。先行監査分類は使用していない。

## Follow-up

- Uの2ケースについて、再接続時のconnector例外または明示scope拒否後に旧Sessionを維持することが正式に期待されるか、現行契約と実際の利用経路を照合する。
