# test-audit-protocol-task-transport-followup 実行Summary

- Task: test-audit-protocol-task-transport-followup
- Worker: slot-1
- Attempt: d23a5657-901e-4521-b614-6943aad898f2
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T14:49:50.119Z

## 実行結果

対象18登録を静的に調査した。入力ループは独立したテスト登録ではない。重要な偽陽性を確認した一方、指定commitの完全な一致と全代替テスト・動的参照は確認できないため、分類は暫定であり、Fや削除可能性は断定しない。テスト・ビルドは実行していない。

## 変更Path

- なし

## 検証

- read-only source inspection: 実施。テスト、ビルド、ネットワーク、変更はいずれも未実施。CI設定の記述は確認したがCIの実行や成否は確認していない。

## Findings

- 報告（未検証）: 基準: A=重要な契約等の検出、B=同一境界・入力・観測・故障を検出する安定代替あり、C=低価値な内部詳細、D=価値とは別の検出上の制限、U=証拠不足。複数ラベルは登録内の異なる assertion に適用する。分類は現在読めたソースに基づき、対象commitの完全な一致は未検証。
- 報告（未検証）: tests/task-transport.test.ts:25 A/D: version:0 の結果APIは {ok:false}、throwing parserは固定Error、Object.freeze例外は {ok:false}。ただし version:0 入力は必須fieldも欠くため、version単独の拒否は証明しない。freeze障害はグローバルmockで実際の通常入力由来の例外ではない。
- 報告（未検証）: tests/task-transport.test.ts:97 A/B: protocol、両endpoint、endpoint集合を固定値で比較。tests/boundary-entrypoints.test.ts:47-64 はprotocolと各endpointを公開package入口で同じ値まで検査するので個別定数の値検査にはB相当の代替があるが、endpoint集合のdeepEqualは別の観測であり登録全体をBとしない。
- 報告（未検証）: tests/task-transport.test.ts:107 A/D: 有効claimの全4属性、result成功、freeze、projectId追加拒否。serializeはrunnerIdだけを見るため全属性保存は確認しない。Project指定拒否は AWOP-05-11-C0-task-transport-protocol.md:29-34,43-48 の明示契約。
- 報告（未検証）: tests/task-transport.test.ts:128 A/D: CLAIMEDのstatus/kind/operationId、EMPTYとPAUSEDの完全な形、reason欠落・未知値・secondCommand拒否を検査。serializerはstatusのみ確認し、期限やcommand全体のwire保存を証明しない。
- 報告（未検証）: tests/task-transport.test.ts:182 A/D: 単一登録内の通常parser 6入力 command/result/event/artifact/git-operation-report/heartbeat、ingress 5入力 result/event/artifact/git-operation-report/heartbeat を各々serialize/parse equality、後者はresult API成功も比較。commandのingress拒否と安全Errorは重要な方向境界。CLI availabilityはこのループに含まれない。parse前後比較は元入力との完全一致を保証しない。
- 報告（未検証）: tests/task-transport.test.ts:226 A: idleのscope不在、leaseのscope存在、両方のround trip、scope/repositoryId不整合2件の拒否。一般heartbeatのround tripは:182と重なるが、scopeと不整合の観測は同一ではない。
- 報告（未検証）: tests/task-transport.test.ts:318 A/D: 専用parserでkind/runner/session/generation、payload側3識別子不在とfreeze、serialize後kindを確認。IDを値として保持する検査であり認証済みSessionや現行generationとの照合、他者なりすまし防止は検査しない。payload配列のfreezeは tests/runner-protocol-contract.test.ts:2689-2711 に別payload境界の類似検査があるがtransport入口での同一代替ではない。
- 報告（未検証）: tests/task-transport.test.ts:338 A/D: 単一登録で repositoryId、payload token、localPath、runnerId の4入力をそれぞれthrow検査。前2種のsecret/path対策およびscope分離は重要だがエラー種別・拒否箇所までは特定しない。tests/runner-protocol-contract.test.ts:2714-2753 はpayload単体の類似拒否でtransport入口の代替ではない。
- 報告（未検証）: tests/task-transport.test.ts:380 A/D: command/commandId/resultId、result/resultId/commandId、event/eventId/artifactId、artifact/artifactId/eventId の4行をループし、各々ID欠落・別種IDのみ拒否、正しいIDあり受入を検査。別種IDの例は正しいIDも欠くため、正しいIDと別種IDが共存する場合の拒否を証明しない。末尾heartbeatはscopeありrepositoryIdなしでも不正なので合成ID固有の拒否を証明しない。
- 報告（未検証）: tests/task-transport.test.ts:417 D: 6入力 version:2、予期せぬfield、projectId:undefined、不正digest、schemaVersion:2、不一致payload.kind はすべて envelope() が resultId を欠くため、runner-api/task-transport.ts:518-523 の別理由だけでも拒否される。後4入力には特に有効なresultIdを補った独立ケースが必要。安全Errorと特定文字列不在は確認するが、その文字列はこれらの入力に含まれず漏洩防止の実証として弱い。accessor/symbolの2入力は別途throwするが理由は未特定。
- 報告（未検証）: tests/task-transport.test.ts:463 A: 10値 credential/token/rawLog/repositoryUrl/localPath/access_token/authToken/api_token/raw_log/local_path をそれぞれmessage直下と有効resultId付きpayload直下で拒否する20入力、1登録。直下は許可field制限、payloadは正規化・suffix規則を通る異なる境界（runner-api/task-transport.ts:262-295,451-460）。深い入れ子や値内の秘密はこのテストでは未確認。
- 報告（未検証）: tests/task-transport.test.ts:494 A/D: command/result serializer後にoperationIdとdigestを各々検査し、例のwireに5種類の文字列がないことを確認。再送同一性に関する AC は AWOP-05-11-C0-task-transport-protocol.md:45-48。機密値を投入しておらず、正規表現は実際の秘密漏洩防止やserializerが独立に入力検証することの証明ではない。
- 報告（未検証）: tests/task-transport.test.ts:511 A/C/D: 正常claim/heartbeat proxyのread順序はC（内部順序、契約上の必要性は未確認）。claim runnerId get例外→false、ingress payload token→false、descriptor例外の伝播、prototype例外→false は別々の観測。proxyは合成境界であり通常JSON入力を表さない。descriptorの予期せぬ例外伝播は runner-api/task-transport.ts:672-677 の公開コメントに対応。
- 報告（未検証）: tests/task-transport.test.ts:545 A/U: 空entriesのCLI payloadはingress resultからCLI固有例外が伝播し、余計なrepositoryIdはfalse、validはok。runner-api/task-transport.ts:621-629,672-677 の例外境界を実際に区別する。ただしCLI不正payloadをexpected invalidでなくunexpectedと扱うことの要件根拠は未確認で、挙動の望ましさはU。
- 報告（未検証）: tests/task-transport.test.ts:556 A/C/D: claim runnerId空、generation:-1 と envelope schemaVersion:0/operationId空/digest不正/generation:-1/payload undefined/projectId空/taskId空/executionId空/runnerId空/resultId空 の計12入力でfalseを確認。Error constructor呼出0はC（性能・実装方針の明示要件は未確認）、global mock下の観測で通常実行の実測ではない。
- 報告（未検証）: tests/task-transport.test.ts:578 C/A: claim runnerId/sessionId/restoreGeneration をnullにした3入力で各々falseと読み取りprefix、envelope operationId空かつdigest不正でfalseと最初の2読み取りを検査。false自体は入力拒否として重要だが、固定read順序と早期停止を公開契約とする根拠は未確認。後者は同時に2属性不正でdigest固有の拒否を証明しない。
- 報告（未検証）: tests/task-transport.test.ts:603 A/U/D: claim result、EMPTY response、commandの3種類でdescriptor例外が同一objectとして伝播、nested envelope get例外はfalse、command get例外は同一objectで伝播。runner-api/task-transport.ts:301-337,467-527,632-650 に実際のcatch範囲の違いがある。ingress以外の例外同一性が意図的公開契約かはU、入力は合成proxy。
- 報告（未検証）: tests/task-transport.test.ts:621 A/C/D: JSON.stringifyをundefined返却とthrowにmockし、いずれも固定公開Error、前者でError構築回数1を検査。固定errorは失敗時の情報秘匿に関連するが、stringify/Errorのmockは合成障害で通常の有効DTOで到達可能か未確認。構築回数の厳密値はC。
- 報告（未検証）: CI選択は実行結果と別: .github/workflows/ci.yml:3-7,38-39 はPRとmain pushの npm test を定義し、package.json:61-65 はbuild、型テスト、tests/*.test.ts をnode:testで選択する。対象はdist/runner-api/index.jsを直接importし、実parser/serializerだがHTTP、TLS、認証、DB、Runner/Control Plane間の実通信ではない。package自己参照入口は別途 tests/boundary-entrypoints.test.ts:14-15 で使う。
- 報告（未検証）: 代替の限界: 調査したpayload単体テストと公開入口テストは、同じtransport入力・観測を一式再現しない。現時点でEのコスト同等性、Fの互換性・動的参照、各箇所の完全な代替を証明する根拠はない。指定read scope外のConsumerを確認していないため、使われていないという結論は不可。

## Follow-up

- 対象commit 81074ac10f0502472cc7f7ffb7597814b71e4a0d と調査対象snapshotの一致を、read-onlyなGit参照が利用できる環境で確認する。
- :417 の各ケースに有効なresultIdを与え、:380 の正しいID＋別種ID、repositoryId付きheartbeat＋合成IDを個別に検査する修正を検討する。
- 削除判断前に各候補の同一境界・同一観測の安定代替、許可された範囲での動的参照と互換性、実境界の保持を個別確認する。
