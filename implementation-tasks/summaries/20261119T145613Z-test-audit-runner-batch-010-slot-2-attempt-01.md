# test-audit-runner-batch-010 実行Summary

- Task: test-audit-runner-batch-010
- Worker: slot-2
- Attempt: d8106961-a5a8-4bd9-9858-92164b9a090a
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T14:56:13.456Z

## 実行結果

静的調査で4ファイルの17宣言・17実行時テストケースを確認。暫定分類はA=13、U=4、B=C=D=E=F=0。Uの重複・重要性の判断、および指定された完全なbaselineとの一致は未検証のためpartial。テストは実行していない。CI実行状況とテストの価値は別軸であり、CI対象でも価値が低い可能性、対象外でも重要な可能性がある。

## 変更Path

- なし

## 検証

- 静的読取: 4対象ファイル、package.json、.github/workflows/ci.yml、spec requirements/04-workflow.md: 完了。実行条件はソースから判定したもので、テスト・CIの実行結果ではない。
- テスト実行: 契約により未実施。

## Findings

- 報告（未検証）: 対象はすべてnode:testの直接登録。c3は8宣言8ケース、c7は7宣言7ケース、c8-d1は1宣言1ケース、cli-claimは1宣言1ケース。登録を増やすループやデータ駆動登録はない。c7:181のsquash/cherry-pickは1テスト内部の2反復であり2ケースではない。
- 報告（未検証）: CI: package.json:15-16,21-23ではnpm testはunit等のみ、test:integration:compiledはintegration直下・1階層下を収集。.github/workflows/ci.yml:72-95はコンパイル後にintegration全体を実行しskip数ゼロを要求する。対象にskipや条件付き登録は見当たらず、CIが先行ステップを通過すれば実行対象。ただし実際のCI結果は未確認でDとは判定しない。
- 報告（未検証）: 仕様根拠: specのrequirements/04-workflow.md:210-230はremote baseを正とし、手動指定のrepository・到達・内容一致・revertなし、squash/cherry-pick対応を要求する。以下のGitテストのAはこの重要境界を維持する暫定判断であり、他テストとの全件比較による唯一性の証明ではない。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:74 — U — installed selection preserves disabled, supplied Host, and component references: disabled構成、供給Host/コンポーネントの参照、5種類の競合拒否、factory未呼出しを1ケースで確認。構成契約と内部参照・呼出し詳細が混在し、重要性と他の安定した代替を確定できない。内部反復はdisabled 3構成とconflict 5構成。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:125 — U — installed alias pairs allow shared references, fallback only on undefined, and retain error priority: 共有参照、undefined fallback、4 aliasのnull競合、4不完全構成のエラー優先順位を検査。公開構成境界か内部優先順位かの切り分け、および代替テストとの同等性が未確認。ループは1登録内の4+4入力。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:511 — A — Context 3 minimal draft delivery and durable replay leave approval and Task creation pending: map付きdraftをhostから送信しfile journalで再生成後replay、provider 1回、draft保持、approvalなし・taskなしを検査。CP側は同ファイルのfixture境界:309-497であり実CPの永続化・認可の証明ではない。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:564 — U — durable conversation journal prevents duplicate Request creation after reconnect: mock filesystem journalを共有しsession変更後DUPLICATE・result ID同一・provider再実行なしを確認。実ファイルの別host再作成を行う同ファイル:511と関連するが、CLI入口と期待statusが異なりBとは断定できない。fixtureは実CPのRequest作成を実行しない。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:630 — U — CLI shell and Web delivery share the started production Supervisor: shell成功後同じhostのWeb handlerでACCEPTED、supervisor呼出しと結果送信を検査。同ファイル:777もCLI/Web構成を検査するが入口とassertionが異なり、完全なBを示せない。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:709 — A — production Host turns a Control Plane authorization rejection into a safe stop: mock transportのAUTHENTICATION_FAILED返却に対するSAFE_STOPPEDと送信結果を検査。CP側の認可実装ではなくRunnerの拒否応答処理。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:777 — A — installed startup composes one C0 Host for CLI ticketization and file-backed Web results: installed hostでCLI message・answer・approval・plan・duplicateとWebを流し、fixture投影の永続状態、回数、再読込を検査。CP stateは同ファイル:309の擬似境界であり実Control Planeや実DBの保証ではない。コマンドのループは4操作を1テスト内で実行。
- 報告（未検証）: tests/integration/awop-09-21-c3-runner-conversation.test.ts:1098 — A — installed default composition uses the authenticated C14 claim/result routes for CLI and Web: fake fetchで認証ヘッダ/claim/deliveryを検査し、実fixture subprocessとGit repository、CLI/Web intake・answerのreplay、機密的な入力やローカルpathの結果非混入を検査。実HTTP接続や実CP認可ではない。内部claimsはwebCommand×2、intakeWeb×2、intakeCli×2、intakeAnswer×2。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:153 — A — confirms a normally merged change and emits only safe integration evidence: 一時bare remoteへのmerge前後に無関係コミットを置き、CONFIRMED/MERGE・SHA・ローカルpath非露出を検査。remote URL判定のみstub。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:181 — A — recognizes squash and cherry-pick integrations without SHA identity equality: 内部パラメータsquash、cherry-pickの2反復でSHA非一致のreal Git統合と方法を検査。1登録・1ケースであり、両反復が別々のnode:testケースではない。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:216 — A — keeps integration WAITING when the selected change is reverted: real Git merge後revertしてremoteにpushしWAITING/REVERTEDを検査。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:233 — A — keeps integration WAITING for content and repository mismatches: 無関係変更ではCONFIRMED、対象path変更ではWAITING/CONTENT_MISMATCH、別repository IDではWAITING/REPOSITORY_MISMATCHを同一ケースで検査。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:271 — A — keeps integration WAITING when a verified deletion is not reflected: 追加分のみremoteへ反映し削除を欠いたときWAITING/CONTENT_MISMATCHをreal Gitで検査。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:290 — A — keeps integration WAITING when the authenticated Git read port cannot fetch the base branch: fetch失敗を注入しWAITING/BASE_BRANCH_UNREACHABLE、エラー詳細の非露出を検査。失敗は模擬で実認証失敗ではない。
- 報告（未検証）: tests/integration/awop-09-21-c7-manual-integration.test.ts:308 — A — keeps integration WAITING when the selected commit has not reached the remote base branch: feature commitがremote baseにないreal Git状態でWAITING/CONTENT_MISMATCHを検査。
- 報告（未検証）: tests/integration/awop-09-21-c8-d1-runner-manual-integration-command.test.ts:124 — A — authenticated Task ingress runs C7 manual integration verification against a temporary Git remote: 既にACCEPTEDなmessageとstub transportをingressに渡し、real Git verifier、file binding/journal、CONFIRMED MERGE、安全な出力、同一command再生時の結果同一・binding publication一回を検査。実transport認証はこのテストでは実施しない。
- 報告（未検証）: tests/integration/awop-09-22-c2-runner-cli-claim.test.ts:81 — A — Runner shell sends only explicit Codex/Claude Task receipt or resume actions and returns safe server decisions: shellからfake fetchへの4操作、Codex receive ACCEPTED/resume DUPLICATE、Claude receive/resume拒否理由、claim path・bearer・owner IDを検査。実serverの意思決定や認証の証明ではない。
- 報告（未検証）: B/Eは同一入力境界・観測結果・故障を検知する具体的な代替の確認を要するため推定しなかった。C/Fも内部詳細だけ・廃止/到達不能である十分な証拠がなく未指定。Aには重要な統合境界を守る暫定評価を含み、リポジトリ全体の網羅的な重複不存在を主張しない。
- 報告（未検証）: baseline: 提供された開始時git状態では直近commitがceec19cで指定baselineの短縮形と一致するが、現在の完全SHAや途中の変更はread-onlyで直接検証できていない。後続変更の証拠は観察していない。

## Follow-up

- Uの4件について、同じ入力境界・観測結果・検知する故障を持つ候補テストを個別照合し、構成エラー優先順位の公開契約性を確認する。
- 必要であれば指定baselineの完全SHAと現在の差分をread-onlyで確認する。
