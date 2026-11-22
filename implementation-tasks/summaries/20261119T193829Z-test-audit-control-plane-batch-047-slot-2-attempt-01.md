# test-audit-control-plane-batch-047 実行Summary

- Task: test-audit-control-plane-batch-047
- Worker: slot-2
- Attempt: 5f79b93d-b95d-45b4-b955-97cf91368163
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:38:29.749Z

## 実行結果

静的調査: 対象は62個のtest宣言、ループ展開後150ケース。暫定分類はA 142、U 8、B/C/D/E/F 0。全ケースの挙動は列挙したが、リポジトリ全体での代替テスト・重複の十分な照合を完了していないため、Aの一意性と最終的な最適化判断は未確定。テスト実行・外部接続・ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト全2025行、package.json、CI workflow、DB bootstrap、要求仕様: 実施。62宣言・150想定ケース、A142/U8。テスト・コマンド実行なし。
- 代替テストのリポジトリ横断照合: 未完了。Aの最終的な一意性・B/Eの有無は確定できない。

## Findings

- 報告（未検証）: 共通接頭辞は tests/integration/request-intake-conversation.test.ts。以下の行番号はすべてこのファイル。Aは実DB・production compositionで重要な契約、認可、atomicity、stale拒否、idempotency、recovery、または利用者フローを検出する暫定判定であり、全リポジトリで唯一であることを証明したものではない。B/Eは同じ入力境界・結果・故障を検出する具体的代替が確認できず付与しない。実行状態と価値は重なり得る。
- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 の通常checkはDB統合を0にし、package.json:45,52 と scripts/quality/database-gate-test-paths.ts:4-9,109-123,141-153 により対象ファイルを除外する。PR用critical gateの一覧にも含まれない（ci.yml:41-105）。workflow_dispatch時は専用gateが対象を明示し（ci.yml:112-151）、tests/fixtures/pr-integration-database.ts:42-49 から tests/fixtures/request-intake-database.ts:9-23,38-50 を呼び、専用schema・RUN_DATABASE_INTEGRATION=1で実行しskipなしを要求する。手動CIで実行可能なのでDではない。実際のCI成功・失敗や実行頻度は未検証。
- 報告（未検証）: 仕様根拠: spec/requirements/03-request-contract.md:70-82,88,132-134,173-181 はWEB/CLI、質問と回答、再送、完全Map、秘密保持、承認・影響解析の同時保存や旧応答互換を規定する。
- 報告（未検証）: 193 A: WEB→CLIでCONTINUE、質問、回答済みprojection、immutable draft、承認待ち、再送DUPLICATE、Task/Executionなし。
- 報告（未検証）: 228 A: legacy textの表示と非遷移、並行redelivery・composition再作成後の一度だけの適用。
- 報告（未検証）: 243 A ×11: dispatch後変更 membership=脱退、permission=権限行削除、role=役割変更、session=閉鎖、generation=現行世代失効、later-message=会話追加、edited-history=件数不変の履歴編集、binding=repository binding失効、map-evidence-deleted=証跡削除、map-version-stale=Map superseded、map-evidence-other-kind=別所有種別証跡。各々delivery拒否、APPLIEDなし、Task/Executionなしを検査。
- 報告（未検証）: 273 A: lease期限切れ・再確保後、古いtokenはcallback前に拒否され、新tokenだけ一度適用・再reserveはDUPLICATE。
- 報告（未検証）: 296 A: question insert DB障害時にrequest状態・質問・APPLIEDをrollbackし、trigger除去後の同一result再試行で1件。
- 報告（未検証）: 317 A: structured result並行redeliveryとcomposition再作成後、質問・APPLIED各1件、再送DUPLICATE。
- 報告（未検証）: 329 A ×6: unanswered=未回答時draft保留とnotice、foreign-repository=対象外repository拒否、missing-evidence=欠落証跡の2回の配信拒否とreceiptなし、version=request version変更拒否、foreign-owner=別ownerの読取nullとresult拒否、foreign-project=別projectの読取nullとresult拒否。全てdraft/versionなし・Task/Executionなし。
- 報告（未検証）: 373 A ×2: message=会話追加、revocation=membership失効の並行writerがDB transaction内のprotected snapshot commitまで待ち、結果が1件適用される。50msの待機観察に依存。
- 報告（未検証）: 409 A: 既存draftと同内容の提出でdigestを保ちdraft1件のまま承認待ち。
- 報告（未検証）: 423 A: immutable version insert障害でdraft、状態、audit、APPLIEDをrollbackし、再試行でversionとauditを保存。
- 報告（未検証）: 511 A: 認証済み表示でreplyを確認し、cookieなしのconversation/item GETは404でrequest ID・user ID・本文を漏らさない。fixture認証は合成。
- 報告（未検証）: 531 A ×5: matching historical ID=既存planへのID省略を含むproposalがversion conflict、changed dependency=依存差分がconflict、duplicate omitted IDs=複数ID省略proposalの受理と既存plan不変、concurrent delivery=同一result並行配信でAPPLIED1件、concurrent differing graphs=競合plan作成はproject lockで直列化され一方のみ成功。plan/task/group/dependency/queue数を検査。
- 報告（未検証）: 684 A ×2: provider=CODEX、CLAUDE_CODE。retained Runnerとproduction append/claim/resultを結合し、質問・CLI回答・draft、WEB/CLI表示、影響保存、journal replayでprovider再起動抑制と重複なしを検査。
- 報告（未検証）: 768 A ×3: name/output=broken JSON/文字列「{」、invalid draft/contract欠落の構造化出力、legacy text-only/テキストのみ。retained CODEX RunnerがSAFE_STOPPED、非公開notice、draft/version/質問なし、次のcontextから不正replyを除外。
- 報告（未検証）: 803 A ×2: invalidation=membership、session。retained Runner成功後に現在の権限またはsessionを失効させ、production delivery到達を確認して拒否、状態・質問・APPLIED不変。
- 報告（未検証）: 829 A: 無効な旧permission projectionが認可済みadminのclarificationを妨げずAPPLIED・OPEN質問・CLARIFYINGを保存。
- 報告（未検証）: 840 A: session再接続で元commandを回収し旧sessionを拒否、新sessionで同じdecisionを再送して質問1件。
- 報告（未検証）: 856 A: 再接続で最新WEB commandだけ回収し、先行commandは旧sessionのまま、次claimはEMPTY。
- 報告（未検証）: 879 A ×5: invalidation=owner、membership、binding、generation、request-version。再接続時にowner変更はRUNNER_UNAVAILABLE、残りはEMPTY、receiptなし。
- 報告（未検証）: 905 A: 他requestの質問への回答を拒否し、会話メッセージ未保存・他質問answeredAt不変。
- 報告（未検証）: 913 A: runner PAUSED時の回答はWAITINGでもansweredとして保存され、REQUEST_ANSWER commandは作られない。
- 報告（未検証）: 927 A: 2質問への先行resultをstale拒否し、最新draftで保存済み回答を確定、再送DUPLICATE、古いcommandを再claimしない。
- 報告（未検証）: 944 A: 未回答質問があるdraftを保留し、安全なnoticeの表示、同一result重複排除、pending解除を確認。
- 報告（未検証）: 952 U: 名前はv2だがfixtureのsendは193-200などで示される現行context v3を使用し、このcaseはimpactAnalysisも省略する。missing evidenceの2回拒否、receipt/draft/version・replyなしを検査するが、329のmissing-evidenceとの実際の境界・拒否原因が同一かは未確認。
- 報告（未検証）: 962 A: 実migration SQLを一時tableに適用し、project/requestで限定された回答時刻backfill、最古回答、resolved既存時刻、notice制約と不正値拒否を検査。
- 報告（未検証）: 1026 A: 認可されたBがMapなしのREFERENCE_ONLYでもAのみがversion対象、assessmentをDBとstore readで保持。
- 報告（未検証）: 1044 A ×9: kind=extra-target、unassessed、uncertain、stale-map、wrong-node、wrong-path、criterion-index、map-node-changed、permission-revoked。それぞれ対象/assessment/Map参照/criterion/認可不整合で拒否しdraft/versionなし・REQUEST_INTAKE維持。
- 報告（未検証）: 1084 A: context v3のdraftにimpactAnalysisなしの場合、receiptはACCEPTED/APPLIEDだがSPECIFICATION_INVALID noticeになりdraft/versionなし・状態不変。
- 報告（未検証）: 1128 A: 同一responseの影響metadataを保存し、表示projectionで内部node ID非公開、再readとresult再送でcommand・request・versionが不変。
- 報告（未検証）: 1151 A: 保存済み影響をrunner offline・session交換後も同じ結果として読む。
- 報告（未検証）: 1162 A: 旧versionのimpact NULLはNOT_SAVEDで、自動analysis commandを作らない。
- 報告（未検証）: 1172 A ×14: change=owner、foreign-request、foreign-project、older-version、request-version、generation、allowed、map、evidence、membership、role、catalog、binding、malformed。保存済み影響readがSTALEとなりcommand追加・Task/Executionなし。
- 報告（未検証）: 1203 A: current restore generationを実際に切替え、旧保存影響がSTALE、新analysis commandなし。finallyで世代を復元。
- 報告（未検証）: 1224 A ×2: failure=metadata更新、receipt APPLIED更新のDB trigger障害。draft/version/APPLIEDと状態をrollbackし、同一result再試行・再配信後に影響COMPLETED、version1件。
- 報告（未検証）: 1250 A: 影響解析の不正map node IDを拒否、draft/versionを作らない。
- 報告（未検証）: 1278 A: manual impactの保存済みresultを新sessionに引き継ぎ、旧session拒否・再配信後APPLIED1件、request不変。
- 報告（未検証）: 1305 A: project行lockがcommand insertをFK経由で待機させることを実PostgreSQLで検証し、解放後のanalysis queue作成を検査。個別のFK名も確認する実装依存部分あり。
- 報告（未検証）: 1347 A: impact result回収後に新analysisをqueueすると回収済みの古いresultは拒否、APPLIEDなし。
- 報告（未検証）: 1368 A ×9: change=latest-command、foreign-runner、membership、role、binding、generation、request-version、conversation、map。新sessionでcurrent commandのみclaim可能またはEMPTY、古いimpact resultを拒否しAPPLIED/versionなし。
- 報告（未検証）: 1407 A ×2: awaiting=false/intake、true/approval waiting。現行function graphとCONTAINS edgeをcontextに渡し、manual impact結果から内部node IDを隠し、request/message/version/mapを不変に保つ。
- 報告（未検証）: 1447 A ×3: change=conversation、map、membership。manual impact dispatch後の変更でresult拒否、draft/versionなし。
- 報告（未検証）: 1461 A: pending会話reply中にmanual impactを開始してもreplyPendingがtrueのまま。
- 報告（未検証）: 1473 A ×2: version=1、2。発行済み旧context commandをv3 reader deployment後もdraftに適用し承認待ち・version1件。
- 報告（未検証）: 1490 A: file 4200件・symbol 140件と関係を持つ64KiB超Mapについて、切捨てなしと末尾参照のimmutable draft保存を検査。実DBの大規模fixtureで高コストの可能性はあるが、同境界を代替するテストを確認していない。
- 報告（未検証）: 1528 A: DBにおけるNOT_ANALYZED、DRAFT_PENDING_CONFIRMATION、CONFIRMED_MAP_UNAVAILABLEの区別と未確認本文・node非公開。
- 報告（未検証）: 1578 A: 通常requester messageで複数質問をresolveしてdraft保存、旧形式answeredAtを捏造しない。
- 報告（未検証）: 1593 A ×2: kind=CONTINUE、CLARIFYING。通常回答で既存質問2件をresolveし、CLARIFYINGでは新質問1件、どちらもdraftなし。
- 報告（未検証）: 1606 U ×7: badReference=foreign-question、missing-question、missing-answer、prior-answer、supervisor-answer、question-created-later、stale-question。draft/versionなし・質問と状態の不変は検出するが、1627-1628はthrowを必須にせず受理後の安全なnoticeも通り得るため、名前の『rejects』どおりの結果やそれぞれの拒否理由は証明できない。
- 報告（未検証）: 1637 A: 通常回答の質問解決とdraft/version/resultをversion insert障害で一緒にrollback、再試行で質問2件resolved・version1件。
- 報告（未検証）: 1663 A ×9: invalid=revoked-member、left-member、downgraded-role、missing-catalog、unapproved-evidence、foreign-evidence、missing-evidence、stale-evidence、approved-evidence。承認後plan ingressで前8種は拒否・plan/task/group/APPLIEDなし、approved-evidenceのみ各1件。
- 報告（未検証）: 1722 A ×2: provider=CODEX、CLAUDE_CODE。retained Runnerによる通常会話・複数回答・Aのみdraft・本人承認・初期Task生成、他owner拒否、対象scopeと実行未作成を確認。CODEXのみreceipt障害によるplan/task/group rollbackと再試行も検証。
- 報告（未検証）: 1820 A: 複数質問の一部だけの解決提案では全質問OPENのままdraftなし、安全な未回答noticeを表示。
- 報告（未検証）: 1839 A: runner offline中に保存したmessageをUNSENT表示しcommandを作らない。
- 報告（未検証）: 1868 A: IDLE読取がmessage・commandを作成しない。
- 報告（未検証）: 1874 A: offline retryはUNSENT、復旧後の並行retryは同じmessage/commandを再利用し、result後COMPLETED、再retryでもcommand1件。
- 報告（未検証）: 1898 A: 元POST idempotency keyでcontext変更後もimmutable commandをreplayし、異なる本文を拒否、message/command各1件。
- 報告（未検証）: 1912 A ×2: change=offline、session。処理中表示とretryで元operation/sessionを保持しcommandを増やさない。
- 報告（未検証）: 1926 A ×7: change=newer-message、request-version、membership、role、foreign-message、foreign-owner、generation。未送信messageのunsafe retryはnull、commandなし。
- 報告（未検証）: 1946 A: command insert障害後も同じmessageがUNSENTのままで、障害除去後のretryでcommand1件・message1件。
- 報告（未検証）: 1965 A ×2: offline=false/sends、true/retries UNSENT。承認待ちの通常chatはintake contextなしで送信され、offline時も復旧・retry可能。
- 報告（未検証）: 1988 A ×2: ambiguous=false/unique question retries、true/ambiguous association is UNCONFIRMED。保存済みANSWERと質問の対応が一意の場合のみretryし、曖昧なら失敗閉鎖。
- 報告（未検証）: 2007 A ×2: exact=true/exact deterministic message association replays、false/unknown association fails closed。旧commandとの対応が確実ならPENDINGとreplay、不明ならUNCONFIRMEDとretry拒否、message/command各1件。
- 報告（未検証）: 分類数は静的に宣言とループ配列を確認した期待登録数であり、実際の実行件数ではない。ファイル内のassertion用ループやfixture生成ループは追加のtest登録ではない。基準commit 926772ffe2e8b13644de942190671860012db6c7は依頼で提示された値であり、現在HEADの独立確認はできていない。

## Follow-up

- 各A候補について同じ入力境界・観測結果・故障を検出する具体的代替テストを照合し、特にDB高コストケースのE可否を確認する。
- 1606の7ケースは意図する拒否とnoticeを仕様に照らして確認し、952のv2表記とmissing-evidenceの検証境界を確認する。
- 必要なら読み取り専用のGit状態確認で対象スナップショットが指定baselineと一致することを確認する。
