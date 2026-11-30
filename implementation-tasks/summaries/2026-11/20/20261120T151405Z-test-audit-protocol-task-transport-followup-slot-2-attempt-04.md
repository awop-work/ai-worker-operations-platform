# test-audit-protocol-task-transport-followup 実行Summary

- Task: test-audit-protocol-task-transport-followup
- Worker: slot-2
- Attempt: 73b8b87c-c994-4149-af77-f3aa973a6092
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-20T15:14:05.457Z

## 実行結果

18件の登録を静的に独立監査し、生成入力・観測・代替・検出限界を記録した。実行は禁止されており未実施。作業開始時のGit情報は対象SHAの短縮形81074acと一致するが、利用可能な読み取り手段では完全SHAと現在のファイル内容の一致を確認していないため、指定snapshotの監査完了とは断定しない。

## 変更Path

- なし

## 検証

- 静的なRead・Grep・Globのみ: 対象テスト、実装、代替テスト、CI選択、正式Ticketを確認。テスト・ビルド・ネットワーク・編集は未実施。完全commit SHAは未確認。

## Findings

- 報告（未検証）: 根拠: 正式Ticket implementation-tasks/05-local-runner/tickets/AWOP-05-11-C0-task-transport-protocol.md:13-48 はHTTPS_PULL、claimのProject非選択、message ingress、identity、秘密情報排除を要求する。README.md:81は期待された不正入力と予期しない例外の区別を説明する。分類は登録全体では混在し得るため観測単位で付す。Dは価値の分類ではなく別軸。
- 報告（未検証）: CI/境界: .github/workflows/ci.yml:16-42 はPR・main pushのjobでnpm testを選択し、package.json:60-65 はbuild後 tests/*.test.ts をnode:testで選択する。18件はいずれも静的に登録される通常testで、ループ入力は個別登録ではない。実行、成功、skip数、CI実績は未確認。tests/task-transport.test.ts:23 はdistの実装を直接importする実parser/serializer境界であり、package名による解決・HTTP・認証・DB・実Runnerは検証しない。Proxyとglobal mockは意図的な人工障害。
- 報告（未検証）: L25 [A/D]: version 0の結果APIが{ok:false}、throw parserが固定Error、Object.freeze例外を結果APIが{ok:false}に変換。README.md:81、runner-api/task-transport.ts:632-656参照。L511は別のget例外で同じfreeze障害の代替ではない。D: freezeはmockで、実環境の故障再現ではない。
- 報告（未検証）: L97 [A/B]: HTTPS_PULL、2 endpoint、endpoint集合を固定値で比較。個別定数・protocolはtests/boundary-entrypoints.test.ts:47-65のpackage自己参照で同一値を比較するためB。ただし集合オブジェクトのキーと値まで比較する部分は当該代替では未検証でA。実HTTP routingの保証はない。
- 報告（未検証）: L107 [A/D]: claimの正常値全体、結果APIとの一致、runnerIdのserialize、freeze、projectId追加拒否。project選択拒否はTicket:30,47固有。D: serializationはrunnerIdのみの検査で全フィールドwire保持は未検証、拒否はエラー種・文言を確認しない。
- 報告（未検証）: L128 [A/D]: CLAIMED(command kind・operationId)、EMPTY全体、PAUSED reason全体、理由欠落・未知理由・secondCommand拒否、CLAIMED serializeのstatus。L107やL182はresponse union境界の代替ではない。D: claimExpiresAtや全commandのwire保持、他の理由、複数command配列や期限異常は検査しない。
- 報告（未検証）: L182 [A/D]: 1登録。general loop=[command,result,event,artifact,git-operation-report,heartbeat]それぞれkindとserialize→parse同値、ingress loop=[result,event,artifact,git-operation-report,heartbeat]それぞれ結果API成功値・kind・round-trip、commandは結果失敗と固定Errorを確認。L226はheartbeatのみで他kindの代替ではない。D: round-trip比較の基準がparsedであるため、parserとserializerが同じfieldを落としても検出できず、CLI availabilityは別登録。
- 報告（未検証）: L226 [A/D]: idle heartbeatのscope不在・runnerId・round-trip、scoped leaseのrepository/project/task/executionとround-trip、scopeありrepository欠落とrepositoryありscope欠落の拒否。L182はidle相当の同値のみでscoped拒否を検出しない。D: lease payload中IDとenvelopeの照合や実lease更新は検査しない。
- 報告（未検証）: L318 [A/D]: CLI availabilityのkind、runner/session/generation、payload側の重複identity不在、serializeのkind、外側とentries freeze。L545のvalid結果APIは値の詳細を観測せず代替ではない。D: fixtureの同値確認で、実Sessionとの認証・照合やwire全体は検証しない。
- 報告（未検証）: L338 [A/D]: 1登録・4入力=[repositoryId追加,payload token追加,payload localPath追加,payload runnerId追加]を専用parserでthrow確認。L463は一般resultの境界でCLI専用scope・厳格payloadの代替ではない。D: project/task/executionをenvelopeに追加する入力はなく、エラー詳細も未確認。
- 報告（未検証）: L380 [A/D]: 1登録・4組=[command/commandId/resultId,result/resultId/commandId,event/eventId/artifactId,artifact/artifactId/eventId]で欠落拒否・wrongIdのみ拒否・expectedId受理。heartbeat+commandIdも拒否。D: wrongId入力には正しいIDがなく、正しいIDと他kind IDの同時存在を拒否するかは検出できない。heartbeat入力はscopeありrepositoryなしでも不正なのでID禁止の独立検証にならない。
- 報告（未検証）: L417 [A/D]: 1登録・6入力=[result version 2,予期せぬtop field,projectId undefined,不正digest,schemaVersion 2,payload kind event]で固定Error。最初の2つは他が正常。後の4つはenvelope置換時にresultIdが欠落し、目的fieldの検証を除去してもID欠落で拒否され得る。L556は正しいresultIdを備えたprojectId空・digest bad等をresult APIで検査するが、同一入力・throw観測ではなく完全代替ではない。accessor sessionIdとsymbol-key拒否も各1入力、正常baselineの上で検証。エラーの非一致対象文字列は各入力に存在せず実際の値漏洩検証として弱い。
- 報告（未検証）: L463 [A/D]: 1登録・10 field=[credential,token,rawLog,repositoryUrl,localPath,access_token,authToken,api_token,raw_log,local_path]×2境界=[message直下,payload直下]の20入力をthrow確認。payloadはresultIdを補完した正常baselineであり、runner-api/task-transport.ts:262-295,407-465の名前正規化・再帰禁止の重要な境界。top-levelはstrictRecordの未知field拒否と重なるが、個別観測は同一入力の既存代替を確認できない。D: ネスト、値内のsecret、全禁止名、実運搬は未検査。
- 報告（未検証）: L494 [A/D]: command/resultをparse→serializeしoperationId・payloadDigestをwireで確認、文字列に特定禁止名がないことを確認。Ticket:45-46の再送identity保持をL182のparsed同値より直接観測。D: 元入力に禁止名がないため禁止値の除去・拒否能力の証明ではなく、他フィールドの保持も部分的。
- 報告（未検証）: L511 [A/U/D]: claim Proxyのget順=[version,runnerId,sessionId,restoreGeneration]、runnerId get例外は{ok:false}、heartbeat ingress順=[version,kind,envelope,sessionId]、payload tokenは{ok:false}、descriptor例外は同一例外伝播、prototype例外は{ok:false}。例外境界はREADME.md:81とrunner-api/task-transport.ts:301-337,632-649,672-677に関係しA。厳密get順の公開互換性は資料不足でU。D: 人工Proxyであり普通のJSON入力ではない。
- 報告（未検証）: L545 [A/D]: CLI availability entries=[]は結果APIからCLI固有Error伝播、repositoryId余分は{ok:false}、validはok:true。README.md:81はCLI例外伝播を明記。L318/338は専用throw parserで結果APIの区別を代替しない。D: 全CLI不正種や実Sessionを確認しない。
- 報告（未検証）: L556 [A/U/D]: 1登録・claim overrides=[runnerId空,restoreGeneration -1]、envelope entries=[schemaVersion 0,operationId空,payloadDigest bad,restoreGeneration -1,payload undefined,projectId空,taskId空,executionId空,runnerId空,resultId空]。各{ok:false}かつmock Error callCount=0。各envelopeには通常resultIdがあり当該fieldだけ不正。正常な結果APIの拒否はA、Error構築回数0が公開互換条件か最適化詳細かはU。D: global Error mockは実行環境依存で例外や操作の全コストを測らない。
- 報告（未検証）: L578 [U/D]: 1登録・claim=[runnerId null→version,runnerId; sessionId null→version,runnerId,sessionId; restoreGeneration null→version,runnerId,sessionId,restoreGeneration]、各{ok:false}と読取停止順を確認。envelopeはoperationId空+digest badで[schemaVersion,operationId]まで。L511は正常入力順で早期停止の代替ではない。順序・短絡の互換性または安全上の必須性は未確定なのでU。Proxy利用のD。
- 報告（未検証）: L603 [A/U/D]: 1登録・descriptor例外を[claim result,EMPTY claim response parser,command parser]の3入力で同一例外として伝播、nested envelope get例外はingress結果失敗、command top get例外は同一例外伝播。結果APIでの予期せぬ例外境界はREADME.md:81に基づきA。throw parserそれぞれのproxy例外同一性は公開互換性の証拠不足でU。L511のingress descriptorとはparser・境界が異なる。
- 報告（未検証）: L621 [A/U/D]: JSON.stringify mockの[undefined,throw]の2状態でclaim serializerが固定Error、undefined時Error constructor呼出し1回。安全なserialization失敗はA、回数1が契約か内部詳細かはU。L494は正常serializationだけ、shared-contracts.test.ts:24-27は別APIで代替不可。D: mockしたundefined/throwで実JSON.stringifyが通常入力にそう振る舞う証明ではない。
- 報告（未検証）: 全体: BはL97の個別定数部分のみ確定。C/E/Fの成立は確認できず、Uを残す。高価なreal boundaryを同等な安価境界で置換できる証拠も、互換性と動的参照を含めた廃止・到達不能の証拠もない。

## Follow-up

- 必要なら対象commit 81074ac10f0502472cc7f7ffb7597814b71e4a0d と監査対象ファイルの完全SHA一致を読み取り専用のGit参照で確認する。
- L417の4入力にresultIdを追加、L380のwrongIdを正IDと共存させた入力および正常idle heartbeatにIDを追加した入力を検討する。これは提案であり変更・実行はしていない。
- Proxyの読み取り順、例外同一性、Error構築回数が公開互換契約か、要件とConsumerの承認済み範囲で確認する。
